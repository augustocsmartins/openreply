import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "../app/api/auth/[...nextauth]/route";
import { createI18n } from "../lib/i18n";

const handlers = vi.hoisted(() => ({
  GET: vi.fn(() => new Response(null, { status: 204 })),
  POST: vi.fn(() => new Response(null, { status: 204 })),
}));

vi.mock("@/lib/auth", () => ({ EMAIL_PROVIDER_ID: "resend", handlers }));
vi.mock("@/lib/i18n/server", () => ({ getI18n: async () => createI18n("en") }));

const origin = "https://openreply.example.test";
const callback = `${origin}/api/auth/callback/resend?token=private-test-token&email=reader%40example.test`;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AUTH_URL", undefined);
  vi.stubEnv("NEXTAUTH_URL", undefined);
});

afterEach(() => vi.unstubAllEnvs());

it("renders a confirmation without passing the GET or token to the page", async () => {
  const response = await GET(new NextRequest(callback));
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(html).toContain('<form method="post">');
  expect(html).not.toContain("private-test-token");
  expect(handlers.GET).not.toHaveBeenCalled();
});

it.each([undefined, "https://other.example.test"])(
  "rejects email confirmations from an unexpected origin (%s)",
  async (requestOrigin) => {
    const request = new NextRequest(callback, {
      method: "POST",
      headers: requestOrigin ? { origin: requestOrigin } : undefined,
    });

    expect((await POST(request)).status).toBe(403);
    expect(handlers.POST).not.toHaveBeenCalled();
  },
);

it("passes a confirmation from the configured public origin through to Auth.js", async () => {
  vi.stubEnv("NEXTAUTH_URL", origin);
  const internalCallback = new URL(callback);
  internalCallback.protocol = "http:";
  internalCallback.host = "openreply:3000";
  const request = new NextRequest(internalCallback, { method: "POST", headers: { origin } });

  expect((await POST(request)).status).toBe(204);
  expect(handlers.POST).toHaveBeenCalledExactlyOnceWith(request);
});

it("passes other Auth.js routes through untouched", async () => {
  const request = new NextRequest(`${origin}/api/auth/session`);
  expect((await GET(request)).status).toBe(204);
  expect(handlers.GET).toHaveBeenCalledExactlyOnceWith(request);
});
