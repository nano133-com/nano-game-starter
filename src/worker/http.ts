// Small helpers for answers and requests. Web APIs only (they run in Workers and in Node tests). The sign-in cookies and their reader are the
// package's (@nano133/nanoterra/connect, /player-signin and /admin-signin): never add a cookie reader of the game's own here.

import { securityHeaders } from "../shared/security";

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });
}

export const fail = (status: number, error: string, extra: Record<string, unknown> = {}) => json({ error, ...extra }, status);

/** Adds the security headers to an answer of the Worker, and no-store to every API answer. */
export function secure(res: Response, api: boolean): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(securityHeaders())) if (!out.headers.has(k)) out.headers.set(k, v);
  if (api && !out.headers.has("Cache-Control")) out.headers.set("Cache-Control", "no-store");
  return out;
}

/**
 * True when the browser says the request comes from this game's own pages. A call that changes something
 * (sign-in, an order) must pass this, so another site cannot make a visitor's browser do it.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("Origin");
  if (origin !== null) return origin === new URL(req.url).origin;
  return req.headers.get("Sec-Fetch-Site") === "same-origin";
}

/** The visitor's IP address as Cloudflare saw it; an IPv6 address by its /64 (one home network). */
export function visitorIp(req: Request): string {
  const ip = req.headers.get("CF-Connecting-IP") ?? "local";
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") + "::/64" : ip;
}

/** True when the request says its body is larger than `maxBytes` (checked before the body is read). */
export const tooLarge = (req: Request, maxBytes = 8192) => Number(req.headers.get("Content-Length") ?? 0) > maxBytes;

export async function readJson(req: Request, maxBytes = 8192): Promise<Record<string, unknown>> {
  if (tooLarge(req, maxBytes)) throw new RangeError("too large");
  const text = await req.text();
  if (text.length > maxBytes) throw new RangeError("too large");
  if (!text) return {};
  const v = JSON.parse(text);
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}
