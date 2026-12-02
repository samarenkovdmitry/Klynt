import { absoluteUrl } from "@/lib/site";

/** PNG logo for HTML email (SVG is blocked in Gmail, Outlook, etc.). */
export const EMAIL_LOGO_PATH = "/klynt-logo-email.png";

export const EMAIL_LOGO_WIDTH = 100;
export const EMAIL_LOGO_HEIGHT = 28;

export function getEmailLogoUrl() {
  return absoluteUrl(EMAIL_LOGO_PATH);
}

/** <head> block for HTML emails: mobile viewport + force light rendering (Android Email/Yandex invert colors otherwise). */
export const EMAIL_HEAD = `<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light" />
</head>`;

export const EMAIL_COLORS = {
  bg: "#F0EAEC",
  ink: "#151A23",
  inkMuted: "#6E746F",
  dark: "#3B1523",
  ice: "#A9C8DA",
  pink: "#E09FB4",
  light: "#F0EAEC",
} as const;

export function buildEmailLogoHtml(siteUrl: string) {
  const logoUrl = absoluteUrl(EMAIL_LOGO_PATH);
  const safeSiteUrl = siteUrl.replace(/"/g, "&quot;");

  return `<a href="${safeSiteUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
  <img
    src="${logoUrl}"
    alt="Klynt"
    width="${EMAIL_LOGO_WIDTH}"
    height="${EMAIL_LOGO_HEIGHT}"
    border="0"
    style="display:block;border:0;outline:none;text-decoration:none;width:${EMAIL_LOGO_WIDTH}px;height:${EMAIL_LOGO_HEIGHT}px;max-width:${EMAIL_LOGO_WIDTH}px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:20px;font-weight:600;color:#151A23;"
  />
</a>`;
}
