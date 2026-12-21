import { notFound } from "next/navigation";
import { requireCompanyUser } from "@/lib/auth";
import { Chat } from "../chat";
import { loadAssistant } from "../data";

export const metadata = { title: "AI Assistant" };

export default async function ConversationPage({ params }: PageProps<"/app/assistant/[id]">) {
  const u = await requireCompanyUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await loadAssistant(u, id);
  if (!data) notFound();
  return <Chat key={id} {...data} conversationId={id} userName={u.name} isAdmin={u.platformRole === "admin"} />;
}
