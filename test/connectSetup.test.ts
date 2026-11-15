// The game's own setup of Sign in from Nanoterra (src/worker/nanoterra.ts), which the package's suite cannot see: the options the game gives the
// part (no option that loosens a check), a placeholder secret on every address (no localDevSecret), and the screens' policy through the Worker.

import { CONNECT_CSP } from "@nano133/nanoterra/connect";
import { connectTestSecret } from "@nano133/nanoterra/connect/conformance";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const given: Record<string, unknown>[] = [];
vi.mock("@nano133/nanoterra/connect/worker", async (load) => {
  const real = await load<typeof import("@nano133/nanoterra/connect/worker")>();
  return { ...real, createWorkerConnect: (env: never, o: Record<string, unknown>) => (given.push(o), real.createWorkerConnect(env, o as never)) };
});

const { default: worker } = await import("../src/worker/index");
const { makeDb, testAccount } = await import("./helpers");
type Env = import("../src/worker/env").Env;

let env: Env;
let close: () => Promise<void>;
beforeAll(async () => {
  const made = await makeDb();
  close = made.close;
  env = { DB: made.db, RECEIVE_ADDRESS: testAccount().address, TEST_MODE: "off", NANOTERRA_CLIENT_ID: "ng_00000000000000000003", NANOTERRA_SECRET: `ns_${"x".repeat(43)}` };
});
afterAll(() => close());

const ROUTES = [["/nanoterra/start", "GET"], [`/nanoterra/callback?code=${"A".repeat(43)}`, "GET"], ["/nanoterra/confirm", "POST"], ["/nanoterra/cancel", "POST"]] as const;
const send = (origin: string, path: string, method: string, e: Env) =>
  worker.fetch(new Request(`${origin}${path}`, { method, headers: { Origin: origin, "Sec-Fetch-Site": "same-origin", "CF-Connecting-IP": "203.0.113.200" } }), e);

describe("Sign in from Nanoterra: the game's own setup of the package's part", () => {
  it("gives the part only the game's own hooks: no option that loosens a check (origins, same, arrived, once, limit, signingKey, localDevSecret, after, csp, render)", async () => {
    given.length = 0;
    await send("https://game.test", "/nanoterra/start", "GET", env);
    expect(given).toHaveLength(1);
    expect(Object.keys(given[0]!).sort()).toEqual(["enabled", "fetch", "keep", "now", "screens", "session", "signIn"]);
    expect(given[0]!.screens).toEqual({ stylesheets: ["/nanoterra-kit.css", "/nanoterra.css"] });
  });

  it("a placeholder secret answers 'set up wrong' (500) on the four routes, also on a local dev server with a local stand-in", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const local = { ...env, NANOTERRA_ORIGIN: "http://127.0.0.1:9" };
      for (const origin of ["https://game.test", "http://localhost:8787", "http://127.0.0.1:8787"])
        for (const [path, method] of ROUTES) {
          const res = await send(origin, path, method, local);
          expect(res.status, `${method} ${origin}${path}`).toBe(500);
          expect(await res.text()).not.toContain("x".repeat(43));
        }
    } finally {
      warn.mockRestore();
    }
  });

  it("the screens keep the package's policy and headers through the Worker's secure()", async () => {
    const strong = { ...env, NANOTERRA_SECRET: connectTestSecret() };
    const res = await send("https://game.test", `/nanoterra/callback?code=${"A".repeat(43)}&state=${"B".repeat(32)}`, "GET", strong);
    expect(res.status).toBe(400);
    expect(res.headers.get("Content-Security-Policy")).toBe(CONNECT_CSP);
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
