import { buildEmailLogoHtml, EMAIL_COLORS, EMAIL_HEAD } from "@/lib/email-brand";
import { getSiteUrl } from "@/lib/site";

export function buildConfirmContent(confirmUrl: string) {
  const siteUrl = getSiteUrl();
  const logoHtml = buildEmailLogoHtml(siteUrl);
  const lines = {
        greeting: "Hey,",
        body: "Confirm your email to finish signing up for Klynt.",
        button: "Confirm email",
        note: "This link works once.",
        fallback: "Or paste this link:",
        sign: "— Klynt",
      };

  const text = [
    lines.greeting,
    "",
    lines.body,
    "",
    `${lines.button}: ${confirmUrl}`,
    "",
    lines.sign,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">${EMAIL_HEAD}
  <body bgcolor="${EMAIL_COLORS.bg}" style="margin:0;padding:0;background:${EMAIL_COLORS.bg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${EMAIL_COLORS.ink};">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="${EMAIL_COLORS.bg}" style="background:${EMAIL_COLORS.bg};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#FFFFFF" style="max-width:560px;background:#FFFFFF;border:1px solid rgba(21,26,35,0.07);border-radius:20px;padding:32px 28px;">
            <tr>
              <td style="padding-bottom:20px;">
                ${logoHtml}
              </td>
            </tr>
            <tr>
              <td style="font-size:16px;line-height:1.7;color:${EMAIL_COLORS.ink};">
                <p style="margin:0 0 16px;">${lines.greeting}</p>
                <p style="margin:0 0 24px;">${lines.body}</p>
                <p style="margin:0 0 24px;">
                  <a href="${confirmUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:${EMAIL_COLORS.ink};color:#FFFFFF;text-decoration:none;padding:12px 28px;border-radius:12px;font-size:15px;font-weight:500;">${lines.button}</a>
                </p>
                <p style="margin:0 0 12px;font-size:13px;color:${EMAIL_COLORS.inkMuted};">${lines.note}</p>
                <p style="margin:0;font-size:13px;color:${EMAIL_COLORS.inkMuted};">${lines.fallback} <a href="${confirmUrl}" style="color:${EMAIL_COLORS.ink};">${confirmUrl}</a></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { text, html };
}

export async function sendConfirmEmail(email: string, confirmUrl: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("Email is not configured. Set RESEND_API_KEY in the environment.");
  }

  const from =
    process.env.CONTACT_FROM_EMAIL?.trim() ||
    "Klynt <onboarding@resend.dev>";

  const { text, html } = buildConfirmContent(confirmUrl);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Confirm your email — Klynt",
      text,
      html,
    }),
  });

  const json = (await res.json().catch(() => null)) as { message?: string } | null;
  if (!res.ok) {
    throw new Error(json?.message || "Failed to send email.");
  }
}
