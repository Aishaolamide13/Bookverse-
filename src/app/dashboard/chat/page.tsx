import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { assistantProviderName, geminiConfigured } from "@/lib/gemini";
import { ChatClient } from "./ChatClient";

export const metadata = { title: "Mimo writing assistant" };
export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <div className="chat-full">
      <div className="main-head" style={{ marginBottom: 16 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Your writing companion</div>
          <h1>Mimo, the writing assistant</h1>
          <p className="muted" style={{ marginTop: 6 }}>Ideas, plot, critique, blurbs, publishing and marketing. Each chat is saved on its own.</p>
        </div>
        <span className={`tag ${geminiConfigured() ? "tag-good" : "tag-warn"}`}>
          {geminiConfigured() ? `${assistantProviderName()} connected` : "Assistant is not switched on"}
        </span>
      </div>
      <ChatClient configured={geminiConfigured()} userName={user.name.split(" ")[0]} />
    </div>
  );
}
