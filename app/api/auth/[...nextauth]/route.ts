import type { NextRequest } from "next/server";
import { EMAIL_PROVIDER_ID, handlers } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

function isEmailCallback(request: NextRequest) {
  // Auth.js ignores empty path segments when parsing the callback.
  const [action, provider] = request.nextUrl.pathname.split("/").filter(Boolean).slice(-2);
  return action === "callback" && provider === EMAIL_PROVIDER_ID;
}

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export async function GET(request: NextRequest) {
  if (!isEmailCallback(request)) return handlers.GET(request);

  const { locale, t } = await getI18n();
  const heading = escapeHtml(t("Confirm sign-in"));
  const button = escapeHtml(t("Continue to OpenReply"));
  const back = escapeHtml(t("Back to sign in"));

  // Submitting to the current URL preserves Auth.js's token and destination.
  return new Response(`<!doctype html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${heading} · OpenReply</title>
  <style>
    :root { color-scheme: dark; font: 100%/1.5 system-ui, sans-serif; }
    body { margin: 0; min-height: 100svh; display: grid; place-items: center; background: #111; color: #fafafa; }
    main { box-sizing: border-box; width: min(26rem, calc(100% - 2rem)); padding: 2rem; border: 1px solid #424242; border-radius: 1rem; background: #1a1a1a; }
    h1 { margin: 0 0 1rem; font-size: 1.5rem; }
    button { width: 100%; min-height: 44px; padding: .5rem 1rem; border: 0; border-radius: .5rem; background: #ff9b59; color: #17110d; font: inherit; font-weight: 600; cursor: pointer; }
    a { display: inline-flex; align-items: center; min-height: 44px; margin-top: .5rem; color: inherit; }
    :focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
  </style>
</head>
<body>
  <main>
    <h1>${heading}</h1>
    <form method="post"><button type="submit">${button}</button></form>
    <a href="/login">${back}</a>
  </main>
</body>
</html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      "Referrer-Policy": "origin",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function POST(request: NextRequest) {
  if (isEmailCallback(request)) {
    const authUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;
    if (request.headers.get("origin") !== new URL(authUrl || request.url).origin) {
      return new Response(null, { status: 403 });
    }
  }
  return handlers.POST(request);
}
