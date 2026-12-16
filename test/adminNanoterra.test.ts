// "Continue with Nanoterra" for /admin (kit 0.27.0), on THIS game's Worker as it is mounted. The admin's sign-in and the player's both come back to
// /nanoterra/callback: mounted in the wrong order, or with one answering for the other, a player's sign-in could open the creator's /admin. The rules of
// the way itself are the package's tests. Nanoterra is a stand-in (the global fetch, only during a request): no request leaves this computer.

import { connectTestSecret } from "@nano133/nanoterra/connect/conformance";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Env } from "../src/worker/env";
import worker from "../src/worker/index";
import { makeDb, testAccount } from "./helpers";

const ORIGIN = "https://game.test";
const owner = testAccount();
const player = { username: "Ann", address: owner.address, playerId: owner.address, character: { v: 1, look: { skin: "#f2c29b", hair: "#3a2a1e", shirt: "#2a9df4", pants: "#1e2a4a", shoes: "#ffffff" }, items: [] } };
let env: Env;
let close: () => Promise<void>;
beforeAll(async () => {
  const made = await makeDb();
  close = made.close;
  env = { DB: made.db, RECEIVE_ADDRESS: owner.address, TEST_MODE: "off", NANOTERRA_CLIENT_ID: "ng_00000000000000000003", NANOTERRA_SECRET: connectTestSecret() };
});
afterAll(() => close());

/** One request as the browser with `cookies` sends it; Nanoterra answers its token call with `answer`. */
async function call(path: string, cookies: string[], answer: unknown = null, body?: unknown) {
  const asked: Record<string, unknown>[] = [];
  const saved = globalThis.fetch;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    asked.push(JSON.parse(String(init.body)));
    return Response.json(answer);
  }) as unknown as typeof fetch;
  try {
    const headers: Record<string, string> = { Cookie: cookies.join("; "), "CF-Connecting-IP": "203.0.113.20", ...(body ? { Origin: ORIGIN, "Content-Type": "application/json" } : {}) };
    const res = await worker.fetch(new Request(`${ORIGIN}${path}`, { method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined }), env);
    return { res, asked, set: res.headers.getSetCookie().map((c) => c.split(";")[0]!) };
  } finally {
    globalThis.fetch = saved;
  }
}
const CODE = "A".repeat(43);
const stateOf = (url: string) => new URL(url).searchParams.get("state")!;

it("an admin sign-in started on /admin opens /admin, and it asks Nanoterra the admin's question", async () => {
  expect(await (await call("/api/config", [])).res.json()).toMatchObject({ nanoterraAdmin: true });
  const start = await call("/api/admin-signin/nanoterra", [], null, {});
  const { url } = (await start.res.json()) as { url: string };
  const back = await call(`/nanoterra/callback?code=${CODE}&state=${stateOf(url)}`, start.set, { admin: true, address: owner.address });
  expect(back.asked).toMatchObject([{ for: "admin", owner: owner.address }]);
  expect(back.res.headers.get("Location")).toBe("/admin");
  expect((await call("/api/admin/summary", back.set)).res.status).toBe(200);
});

it("a player's sign-in from Nanoterra, even with the owner's own address, opens no /admin", async () => {
  const start = await call("/nanoterra/start", []);
  const back = await call(`/nanoterra/callback?code=${CODE}&state=${stateOf(start.res.headers.get("Location")!)}`, start.set, { ...player, admin: true });
  expect(back.asked).toHaveLength(1);
  expect(back.asked[0]).not.toHaveProperty("for");
  expect((await call("/api/admin/summary", [...start.set, ...back.set])).res.status).toBe(401);
  expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE scope = 'admin' AND via <> 'nanoterra-admin'").first<{ n: number }>())!.n).toBe(0);
});
