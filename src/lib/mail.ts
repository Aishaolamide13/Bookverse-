/**
 * Email sending. Uses Resend when RESEND_API_KEY is set.
 * Without a key, the caller gets `sent: false` so the UI can be honest about it.
 */
export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendMail(input: { to: string; subject: string; text: string; html?: string }): Promise<{ sent: boolean; reason?: string }> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "BookVerse <onboarding@resend.dev>";
  if (!key) return { sent: false, reason: "Email delivery is not set up yet." };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, text: input.text, ...(input.html ? { html: input.html } : {}) }),
    });
    if (!res.ok) {
      console.error("[mail] resend failed", res.status, await res.text().catch(() => ""));
      return { sent: false, reason: "The email service did not accept the message." };
    }
    return { sent: true };
  } catch (error) {
    console.error("[mail] send error", error);
    return { sent: false, reason: "Could not reach the email service." };
  }
}

export function appUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
