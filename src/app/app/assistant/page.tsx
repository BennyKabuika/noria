import { requireCompanyUser } from "@/lib/auth";
import { Chat } from "./chat";
import { loadAssistant } from "./data";

export const metadata = { title: "AI Assistant" };

export default async function AssistantPage() {
  const u = await requireCompanyUser();
  const data = (await loadAssistant(u))!;
  return <Chat key="new" {...data} conversationId={null} userName={u.name} isAdmin={u.platformRole === "admin"} />;
}
