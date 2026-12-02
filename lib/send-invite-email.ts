import { buildEmailLogoHtml, EMAIL_COLORS, EMAIL_HEAD } from "@/lib/email-brand";
import { getSiteUrl } from "@/lib/site";

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildInviteContent(projectName: string, inviterName: string | null, acceptUrl: string) {
  const siteUrl = getSiteUrl();
  const logoHtml = buildEmailLogoHtml(siteUrl);
  const safeName = escapeHtml(projectName);
  const lines = {
        greeting: "Hey,",
        inviter: inviterName ? `${escapeHtml(inviterName)} invited you` : "You've been invited",
        body: "Klynt keeps track of project decisions across tools like Figma, Slack, Telegram and Linear, and flags changes that could put them in question.",
        button: "Accept invite",
        fallback: "Or paste this link:",
        sign: "— Klynt",
      };

  const joinText = `${inviterName ? inviterName + " invited you" : "You've been invited"} to join "${projectName}" on Klynt.`;

  const text = [
    lines.greeting,
    "",
    joinText,
    "",
    lines.body,
    "",
    `${lines.button}: ${acceptUrl}`,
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
                <p style="margin:0 0 16px;">${lines.inviter} to join <strong>${safeName}</strong> on Klynt.</p>
                <p style="margin:0 0 24px;">${lines.body}</p>
                <p style="margin:0 0 24px;">
                  <a href="${acceptUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:${EMAIL_COLORS.ink};color:#FFFFFF;text-decoration:none;padding:12px 28px;border-radius:12px;font-size:15px;font-weight:500;">${lines.button}</a>
                </p>
                <p style="margin:0;font-size:13px;color:${EMAIL_COLORS.inkMuted};">${lines.fallback} <a href="${acceptUrl}" style="color:${EMAIL_COLORS.ink};">${acceptUrl}</a></p>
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

export async function sendProjectInviteEmail(
  email: string,
  projectName: string,
  inviterName: string | null,
  acceptUrl: string,
) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("Email is not configured. Set RESEND_API_KEY in the environment.");
  }

  const from =
    process.env.CONTACT_FROM_EMAIL?.trim() ||
    "Klynt <onboarding@resend.dev>";

  const { text, html } = buildInviteContent(projectName, inviterName, acceptUrl);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `You're invited to ${projectName} on Klynt`,
      text,
      html,
    }),
  });

  const json = (await res.json().catch(() => null)) as { message?: string } | null;
  if (!res.ok) {
    throw new Error(json?.message || "Failed to send email.");
  }
}
