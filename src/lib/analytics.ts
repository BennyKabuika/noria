import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v ?? 0);

export async function companyStats(companyId: string) {
  const db = await getDb();
  const one = async (q: ReturnType<typeof sql>) => ((await db.execute(q)).rows[0] ?? {}) as Row;
  const [users, docs, msgs, convs, active] = await Promise.all([
    one(sql`SELECT count(*) FILTER (WHERE active) AS active, count(*) AS total, count(*) FILTER (WHERE invite_token IS NOT NULL) AS invited FROM users WHERE company_id = ${companyId}`),
    one(sql`SELECT count(*) AS total,
                   count(*) FILTER (WHERE status = 'approved') AS approved,
                   count(*) FILTER (WHERE status = 'pending') AS pending,
                   count(*) FILTER (WHERE status = 'draft') AS draft,
                   count(*) FILTER (WHERE status = 'archived') AS archived,
                   count(*) FILTER (WHERE index_status = 'indexed') AS indexed,
                   count(*) FILTER (WHERE index_status = 'failed') AS failed,
                   coalesce(sum(chunk_count), 0) AS chunks
            FROM documents WHERE company_id = ${companyId}`),
    one(sql`SELECT count(*) FILTER (WHERE role = 'user') AS questions,
                   count(*) FILTER (WHERE role = 'assistant' AND (answer_type = 'not_found' OR feedback = 'down' OR error IS NOT NULL)) AS unsatisfied,
                   count(*) FILTER (WHERE role = 'assistant' AND feedback = 'up') AS liked,
                   count(*) FILTER (WHERE role = 'assistant' AND feedback = 'down') AS disliked,
                   avg(latency_ms) FILTER (WHERE role = 'assistant' AND latency_ms IS NOT NULL) AS latency
            FROM messages WHERE company_id = ${companyId}`),
    one(sql`SELECT count(*) AS total FROM conversations WHERE company_id = ${companyId}`),
    one(sql`SELECT count(DISTINCT c.user_id) AS n FROM conversations c
            JOIN messages m ON m.conversation_id = c.id AND m.role = 'user'
            WHERE c.company_id = ${companyId} AND m.created_at > now() - interval '30 days'`),
  ]);
  const activeUsers = num(users.active);
  return {
    employees: activeUsers,
    employeesTotal: num(users.total),
    invited: num(users.invited),
    documents: num(docs.total),
    approved: num(docs.approved),
    pending: num(docs.pending),
    draft: num(docs.draft),
    archived: num(docs.archived),
    indexed: num(docs.indexed),
    indexFailed: num(docs.failed),
    chunks: num(docs.chunks),
    questions: num(msgs.questions),
    conversations: num(convs.total),
    unsatisfied: num(msgs.unsatisfied),
    liked: num(msgs.liked),
    disliked: num(msgs.disliked),
    avgLatencyMs: Math.round(num(msgs.latency)),
    activeUsers30d: num(active.n),
    usageRate: activeUsers ? Math.round((num(active.n) / activeUsers) * 100) : 0,
  };
}

export async function questionsPerDay(companyId: string, days = 30) {
  const db = await getDb();
  const res = await db.execute(sql`
    SELECT to_char(d.day, 'YYYY-MM-DD') AS day, coalesce(count(m.id), 0) AS n
    FROM generate_series((now() - (${days - 1} || ' days')::interval)::date, now()::date, '1 day') AS d(day)
    LEFT JOIN messages m ON m.company_id = ${companyId} AND m.role = 'user' AND m.created_at::date = d.day
    GROUP BY d.day ORDER BY d.day`);
  return (res.rows as Row[]).map((r) => ({ day: String(r.day), n: num(r.n) }));
}

export async function unsatisfiedQuestions(companyId: string, limit = 10) {
  const db = await getDb();
  const res = await db.execute(sql`
    SELECT a.id, a.answer_type, a.feedback, a.feedback_comment, a.error, a.created_at,
           (SELECT q.content FROM messages q WHERE q.conversation_id = a.conversation_id AND q.role = 'user' AND q.created_at <= a.created_at ORDER BY q.created_at DESC LIMIT 1) AS question,
           u.name AS user_name
    FROM messages a
    JOIN conversations c ON c.id = a.conversation_id
    JOIN users u ON u.id = c.user_id
    WHERE a.company_id = ${companyId} AND a.role = 'assistant'
      AND (a.answer_type = 'not_found' OR a.feedback = 'down' OR a.error IS NOT NULL)
    ORDER BY a.created_at DESC LIMIT ${limit}`);
  return res.rows as {
    id: string;
    answer_type: string | null;
    feedback: string | null;
    feedback_comment: string | null;
    error: string | null;
    created_at: string;
    question: string | null;
    user_name: string;
  }[];
}

export async function answerTypeBreakdown(companyId: string) {
  const db = await getDb();
  const res = await db.execute(sql`
    SELECT coalesce(answer_type, CASE WHEN error IS NOT NULL THEN 'error' ELSE 'unknown' END) AS t, count(*) AS n
    FROM messages WHERE company_id = ${companyId} AND role = 'assistant' GROUP BY 1 ORDER BY 2 DESC`);
  return (res.rows as Row[]).map((r) => ({ type: String(r.t), n: num(r.n) }));
}

export async function topDocuments(companyId: string, limit = 8) {
  const db = await getDb();
  const res = await db.execute(sql`
    SELECT s->>'documentName' AS name, count(*) AS n
    FROM messages m, jsonb_array_elements(m.sources) s
    WHERE m.company_id = ${companyId} AND m.role = 'assistant'
    GROUP BY 1 ORDER BY 2 DESC LIMIT ${limit}`);
  return (res.rows as Row[]).map((r) => ({ name: String(r.name), n: num(r.n) }));
}

export async function usageByDepartment(companyId: string) {
  const db = await getDb();
  const res = await db.execute(sql`
    SELECT coalesce(d.name, 'Sans département') AS name, count(m.id) AS n
    FROM messages m
    JOIN conversations c ON c.id = m.conversation_id
    JOIN users u ON u.id = c.user_id
    LEFT JOIN departments d ON d.id = u.department_id
    WHERE m.company_id = ${companyId} AND m.role = 'user'
    GROUP BY 1 ORDER BY 2 DESC`);
  return (res.rows as Row[]).map((r) => ({ name: String(r.name), n: num(r.n) }));
}
