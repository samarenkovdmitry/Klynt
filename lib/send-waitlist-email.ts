import { buildEmailLogoHtml } from "@/lib/email-brand";
import { getSiteUrl } from "@/lib/site";

function buildBetaAccessContent(accessUrl: string) {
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
<html lang="en">
  <body style="margin:0;padding:0;background:#F5F4EF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1B17;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F5F4EF;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid rgba(28,27,23,0.08);border-radius:20px;padding:32px 28px;">
            <tr>
              <td style="padding-bottom:24px;">
                ${logoHtml}
              </td>
            </tr>
            <tr>
              <td style="font-size:16px;line-height:1.7;color:#1C1B17;">
                <p style="margin:0 0 16px;">${lines.greeting}</p>
                <p style="margin:0 0 16px;">${lines.ready}</p>
                <p style="margin:0 0 16px;">${lines.body}</p>
                <p style="margin:0 0 24px;">
                  <a href="${accessUrl}" style="display:inline-block;background:#1C1B17;color:#F5F4EF;text-decoration:none;padding:12px 28px;border-radius:999px;font-size:15px;font-weight:500;">${lines.button}</a>
                </p>
                <p style="margin:0 0 16px;font-size:13px;color:#6B675F;">${lines.note}</p>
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


function buildSignInContent(accessUrl: string) {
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
<html lang="en">
  <body style="margin:0;padding:0;background:#F5F4EF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1B17;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F5F4EF;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid rgba(28,27,23,0.08);border-radius:20px;padding:32px 28px;">
            <tr><td style="padding-bottom:24px;">${logoHtml}</td></tr>
            <tr>
              <td style="font-size:16px;line-height:1.7;color:#1C1B17;">
                <p style="margin:0 0 16px;">${lines.greeting}</p>
                <p style="margin:0 0 24px;">${lines.body}</p>
                <p style="margin:0 0 24px;">
                  <a href="${accessUrl}" style="display:inline-block;background:#1C1B17;color:#F5F4EF;text-decoration:none;padding:12px 28px;border-radius:999px;font-size:15px;font-weight:500;">${lines.button}</a>
                </p>
                <p style="margin:0 0 12px;font-size:13px;color:#6B675F;">${lines.note}</p>
                <p style="margin:0;font-size:13px;color:#6B675F;">${lines.fallback} ${accessUrl}</p>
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
