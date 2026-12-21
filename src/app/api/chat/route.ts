import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { MessageSource } from "@/db/schema";
import { AuthError, apiUser } from "@/lib/auth";
import { describeAIError, getAIConfig, getClient } from "@/lib/ai";
import { buildSystemPrompt, formatPassages, loadCompanyContext, retrieve, type RetrievedPassage } from "@/lib/rag";
import { ANSWER_TYPES } from "@/lib/constants";

export const maxDuration = 120;

const bodySchema = z.object({
  conversationId: z.string().uuid().nullish(),
  message: z.string().trim().min(1).max(4000),
});

const toSource = (p: RetrievedPassage): MessageSource => {
  const { content, ...rest } = p;
  void content;
  return rest;
};

const TAG_RE = /^\s*\[\[TYPE:([a-z_]+)\]\]\s*\n?/;

export async function POST(req: Request) {
  let user;
  try {
    user = await apiUser();
  } catch (e) {
    const status = e instanceof AuthError ? e.status : 401;
    return Response.json({ error: (e as Error).message }, { status });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Requête invalide" }, { status: 400 });
  const { message } = parsed.data;
  const db = await getDb();

  // Conversation ownership is checked server-side.
  let conversationId = parsed.data.conversationId ?? null;
  if (conversationId) {
    const conv = await db.query.conversations.findFirst({
      where: and(
        eq(schema.conversations.id, conversationId),
        eq(schema.conversations.userId, user.id),
        eq(schema.conversations.companyId, user.companyId),
      ),
    });
    if (!conv) return Response.json({ error: "Conversation introuvable" }, { status: 404 });
  } else {
    const [conv] = await db
      .insert(schema.conversations)
      .values({
        companyId: user.companyId,
        userId: user.id,
        title: message.length > 70 ? `${message.slice(0, 67)}…` : message,
      })
      .returning();
    conversationId = conv.id;
  }

  const history = await db
    .select({ role: schema.messages.role, content: schema.messages.content })
    .from(schema.messages)
    .where(and(eq(schema.messages.conversationId, conversationId), eq(schema.messages.companyId, user.companyId)))
    .orderBy(desc(schema.messages.createdAt))
    .limit(8);
  history.reverse();

  await db.insert(schema.messages).values({
    companyId: user.companyId,
    conversationId,
    role: "user",
    content: message,
  });
  await db
    .update(schema.conversations)
    .set({ updatedAt: new Date() })
    .where(eq(schema.conversations.id, conversationId));

  const encoder = new TextEncoder();
  const convId = conversationId;
  const u = user;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      const started = Date.now();
      send({ type: "meta", conversationId: convId });

      const saveError = async (err: string) => {
        const [m] = await db
          .insert(schema.messages)
          .values({ companyId: u.companyId, conversationId: convId, role: "assistant", content: "", error: err })
          .returning();
        send({ type: "error", error: err, messageId: m.id });
      };

      let cfg;
      let passages: RetrievedPassage[] = [];
      try {
        cfg = await getAIConfig(u.companyId);
        const client = getClient(cfg);
        // Use recent context to make follow-up questions retrievable.
        const lastUser = [...history].reverse().find((h) => h.role === "user")?.content;
        const searchQuery = message.length < 60 && lastUser ? `${lastUser}\n${message}` : message;
        passages = await retrieve(u, cfg, searchQuery);
        send({ type: "status", text: passages.length ? `${passages.length} passages trouvés` : "Aucun passage pertinent" });

        const ctx = await loadCompanyContext(u.companyId);
        const dept = ctx.departments.find((d) => d.id === u.departmentId)?.name;
        const system = buildSystemPrompt(ctx, cfg, { name: u.name, department: dept, jobTitle: u.jobTitle });

        const completion = await client.chat.completions.create({
          model: cfg.chatModel,
          // Reasoning models (o-series, gpt-5) only accept the default temperature.
          ...(/^(o\d|gpt-5)/.test(cfg.chatModel) ? {} : { temperature: cfg.temperature }),
          stream: true,
          messages: [
            { role: "system", content: system },
            ...history
              .filter((h) => h.content)
              .map((h) => ({ role: h.role as "user" | "assistant", content: h.content })),
            {
              role: "user",
              content: `PASSAGES DOCUMENTAIRES (connaissances de l'entreprise accessibles à cet utilisateur) :\n\n${formatPassages(passages)}\n\n=====\nQUESTION DU COLLABORATEUR :\n${message}`,
            },
          ],
        });

        let full = "";
        let head = "";
        let headDone = false;
        let answerType: string | null = null;
        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (!delta) continue;
          if (!headDone) {
            head += delta;
            const m = head.match(TAG_RE);
            if (m) {
              answerType = m[1];
              headDone = true;
              const rest = head.slice(m[0].length);
              if (rest) {
                full += rest;
                send({ type: "delta", text: rest });
              }
              send({ type: "answerType", answerType });
            } else if (head.length > 40 || (head.includes("\n") && !head.trimStart().startsWith("[["))) {
              headDone = true;
              full += head;
              send({ type: "delta", text: head });
            }
            continue;
          }
          full += delta;
          send({ type: "delta", text: delta });
        }
        if (!headDone && head) {
          const m = head.match(TAG_RE);
          if (m) answerType = m[1];
          full += m ? head.slice(m[0].length) : head;
          send({ type: "delta", text: m ? head.slice(m[0].length) : head });
        }
        if (!answerType || !(answerType in ANSWER_TYPES)) answerType = passages.length ? "general_info" : "not_found";

        // Keep only the sources the model actually cited.
        const cited = new Set([...full.matchAll(/\[(\d{1,2})\]/g)].map((m) => Number(m[1])));
        let sources: MessageSource[] = passages
          .filter((p) => cited.has(p.index))
          .map(toSource);
        if (!sources.length && answerType !== "not_found")
          sources = passages.slice(0, 3).map(toSource);

        const [saved] = await db
          .insert(schema.messages)
          .values({
            companyId: u.companyId,
            conversationId: convId,
            role: "assistant",
            content: full.trim(),
            answerType,
            sources,
            model: cfg.chatModel,
            latencyMs: Date.now() - started,
            topScore: passages[0]?.score ?? null,
          })
          .returning();
        send({ type: "done", messageId: saved.id, answerType, sources });
      } catch (e) {
        console.error("[chat]", e);
        await saveError(describeAIError(e));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Message history for a conversation owned by the current user. */
export async function GET(req: Request) {
  try {
    const u = await apiUser();
    const id = new URL(req.url).searchParams.get("conversationId");
    if (!id) return Response.json({ error: "conversationId requis" }, { status: 400 });
    const db = await getDb();
    const conv = await db.query.conversations.findFirst({
      where: and(eq(schema.conversations.id, id), eq(schema.conversations.userId, u.id)),
    });
    if (!conv) return Response.json({ error: "Introuvable" }, { status: 404 });
    const msgs = await db
      .select()
      .from(schema.messages)
      .where(eq(schema.messages.conversationId, id))
      .orderBy(asc(schema.messages.createdAt));
    return Response.json({ conversation: conv, messages: msgs });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: e instanceof AuthError ? e.status : 500 });
  }
}
