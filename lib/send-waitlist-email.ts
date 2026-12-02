import { buildEmailLogoHtml, EMAIL_COLORS, EMAIL_HEAD } from "@/lib/email-brand";
import { getSiteUrl } from "@/lib/site";

export function buildBetaAccessContent(accessUrl: string) {
  const siteUrl = getSiteUrl();
  const logoHtml = buildEmailLogoHtml(siteUrl);
  const lines = {
        greeting: "Hey,",
        ready: "Your Klynt workspace is ready.",
        body: "We set up a sample project so you can see how Klynt tracks decisions: what changed, what's approved, and what still needs attention.",
        button: "Open Klynt",
        note: "This link signs you in instantly. No password needed.",
        sign: "— Dmitry",
      };

  const text = [
    lines.greeting,
    "",
    lines.ready,
    "",
    lines.body,
    "",
    `${lines.button}: ${accessUrl}`,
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
                <p style="margin:0 0 16px;">${lines.ready}</p>
                <p style="margin:0 0 16px;">${lines.body}</p>
                <p style="margin:0 0 24px;">
                  <a href="${accessUrl}" style="display:inline-block;background:${EMAIL_COLORS.ink};color:#FFFFFF;text-decoration:none;padding:12px 28px;border-radius:12px;font-size:15px;font-weight:500;">${lines.button}</a>
                </p>
                <p style="margin:0 0 16px;font-size:13px;color:${EMAIL_COLORS.inkMuted};">${lines.note}</p>
                <p style="margin:0;">${lines.sign}</p>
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


export function buildSignInContent(accessUrl: string) {
  const siteUrl = getSiteUrl();
  const logoHtml = buildEmailLogoHtml(siteUrl);
  const lines = {
    greeting: "Hey,",
    body: "Use this link to sign in to Klynt.",
    button: "Sign in to Klynt",
    note: "This link signs you in instantly. No password needed.",
    fallback: "Or paste this link:",
    sign: "— Klynt",
  };

  const text = [
    lines.greeting,
    "",
    lines.body,
    "",
    `${lines.button}: ${accessUrl}`,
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
            <tr><td style="padding-bottom:20px;">${logoHtml}</td></tr>
            <tr>
              <td style="font-size:16px;line-height:1.7;color:${EMAIL_COLORS.ink};">
                <p style="margin:0 0 16px;">${lines.greeting}</p>
                <p style="margin:0 0 24px;">${lines.body}</p>
                <p style="margin:0 0 24px;">
                  <a href="${accessUrl}" style="display:inline-block;background:${EMAIL_COLORS.ink};color:#FFFFFF;text-decoration:none;padding:12px 28px;border-radius:12px;font-size:15px;font-weight:500;">${lines.button}</a>
                </p>
                <p style="margin:0 0 12px;font-size:13px;color:${EMAIL_COLORS.inkMuted};">${lines.note}</p>
                <p style="margin:0;font-size:13px;color:${EMAIL_COLORS.inkMuted};">${lines.fallback} <a href="${accessUrl}" style="color:${EMAIL_COLORS.ink};">${accessUrl}</a></p>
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

export async function sendBetaAccessEmail(email: string, accessUrl: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Email is not configured. Set RESEND_API_KEY in the environment."
    );
  }

  const from =
    process.env.CONTACT_FROM_EMAIL?.trim() ||
    "Klynt <onboarding@resend.dev>";

  const { text, html } = buildBetaAccessContent(accessUrl);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your Klynt workspace is ready",
      text,
      html,
    }),
  });

  const json = (await res.json().catch(() => null)) as {
    message?: string;
  } | null;

  if (!res.ok) {
    throw new Error(json?.message || "Failed to send email.");
  }
}

export async function sendSignInEmail(email: string, accessUrl: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("Email is not configured. Set RESEND_API_KEY in the environment.");
  }

  const from = process.env.CONTACT_FROM_EMAIL?.trim() || "Klynt <onboarding@resend.dev>";
  const { text, html } = buildSignInContent(accessUrl);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Sign in to Klynt",
      text,
      html,
    }),
  });

  const json = (await res.json().catch(() => null)) as { message?: string } | null;
  if (!res.ok) throw new Error(json?.message || "Failed to send email.");
}
