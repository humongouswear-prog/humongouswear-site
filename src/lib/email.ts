import "server-only";

export const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Emails the owner via Resend. Without RESEND_API_KEY it logs instead, so development never needs an account. */
export async function sendOwnerEmail({ subject, html, replyTo }: { subject: string; html: string; replyTo?: string }) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.OWNER_EMAIL || "Humongous.wear@gmail.com";
  if (!key) {
    console.info(`[email skipped: no RESEND_API_KEY] "${subject}" → ${to}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || "Humongous <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) console.error(`[email failed] "${subject}": ${res.status} ${await res.text()}`);
}
