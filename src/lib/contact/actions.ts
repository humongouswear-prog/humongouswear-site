"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getDb, previewMode } from "@/lib/db";
import { escHtml as esc, sendOwnerEmail } from "@/lib/email";
import { rateLimit } from "@/lib/orders/rate-limit";
import { formatJordanMobile } from "@/lib/orders/phone";
import { parseContact } from "./parse";
import { waLink } from "@/lib/whatsapp";
import { site } from "@/lib/site";

export type ContactState = {
  status: "idle" | "sent" | "error";
  fieldErrors?: Partial<Record<"name" | "contact" | "message", string>>;
  formError?: "rateLimited" | "generic" | "preview";
  values?: { name?: string; contact?: string; message?: string };
};

const schema = z.object({
  name: z.string().trim().min(2, "name").max(80, "name"),
  contact: z.string().trim().max(120, "contact").refine((v) => parseContact(v) !== null, "contact"),
  message: z.string().trim().min(5, "message").max(2000, "messageLong"),
});

export async function sendContactMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  const values = {
    name: String(form.get("name") ?? ""),
    contact: String(form.get("contact") ?? ""),
    message: String(form.get("message") ?? ""),
  };
  // Honeypot: bots fill every field. Pretend it worked so they don't retry.
  if (String(form.get("company") ?? "").trim()) return { status: "sent" };

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: ContactState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof NonNullable<ContactState["fieldErrors"]>;
      fieldErrors[k] ??= issue.message;
    }
    return { status: "error", fieldErrors, values };
  }

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!rateLimit(`contact:${ip}`, 5, 10 * 60_000)) return { status: "error", formError: "rateLimited", values };

  if (previewMode()) return { status: "error", formError: "preview", values };

  const { name, message } = parsed.data;
  const contact = parseContact(parsed.data.contact)!;
  try {
    const db = await getDb();
    await db.query("insert into contact_messages (name, contact, message) values ($1, $2, $3)", [name, contact.value, message]);
  } catch (e) {
    console.error("[contact] save failed", e);
    return { status: "error", formError: "generic", values };
  }

  const reply =
    contact.kind === "phone"
      ? `<a href="${waLink(`Hi ${name}, thanks for your message to Humongous.`, contact.value.replace(/^\+/, ""))}">WhatsApp ${esc(name)} (${formatJordanMobile(contact.value)})</a>`
      : `<a href="mailto:${esc(contact.value)}">Email ${esc(name)} (${esc(contact.value)})</a>`;
  await sendOwnerEmail({
    subject: `Message from ${name} on the website`,
    html: `<h2 style="font-weight:300">Message from ${esc(name)}</h2>
      <p style="white-space:pre-wrap">${esc(message)}</p>
      <p>${reply} · <a href="${site.url}/admin/messages">Open messages in the admin</a></p>`,
    replyTo: contact.kind === "email" ? contact.value : undefined,
  });

  return { status: "sent" };
}
