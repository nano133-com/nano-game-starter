// The package's conformance suite for Sign in from Nanoterra (@nano133/nanoterra/connect/conformance: 25 rules of nano133.com's protocol and of its
// Launch check), run on THIS game's Worker as it is mounted: every request goes through src/worker/index.ts's fetch, as in production, and the
// session is read with the game's own player sign-in. So a route mounted wrong, a Continue or a press that makes no session (or the admin cookie in
// its place), or a reader of the wrong cookie fails a case here. nano133.com's token route is the suite's stand-in (the global fetch, only during a
// request): no request leaves this computer.

import { connectConformance, connectTestSecret, type ConnectHarness } from "@nano133/nanoterra/connect/conformance";
import { afterAll, beforeAll, describe, it } from "vitest";
import type { Env } from "../src/worker/env";
import worker from "../src/worker/index";
import { playerSignin } from "../src/worker/player";
import { makeDb, testAccount } from "./helpers";

const CLIENT_ID = "ng_00000000000000000002";
// A test secret of nano133.com's shape, new at each run: never the game's real secret.
const SECRET = connectTestSecret();
let env: Env;
let close: () => Promise<void>;

beforeAll(async () => {
  const made = await makeDb();
  close = made.close;
  env = { DB: made.db, RECEIVE_ADDRESS: testAccount().address, TEST_MODE: "off", NANOTERRA_CLIENT_ID: CLIENT_ID, NANOTERRA_SECRET: SECRET };
});
afterAll(() => close());

const site = new Request("https://game.test/");

describe("Sign in from Nanoterra: the package's conformance suite on this game's mounted Worker", () => {
  for (const c of connectConformance(async (token) => {
    const harness: ConnectHarness = {
      clientId: CLIENT_ID,
      secret: SECRET,
      handle: async (req) => {
        const saved = globalThis.fetch;
        globalThis.fetch = token;
        try {
          return await worker.fetch(req, env);
        } finally {
          globalThis.fetch = saved;
        }
      },
      // The game's own session reader (the cookie `session`): the address a Cookie header is signed in as, or null.
      signedIn: async (cookie) => (await playerSignin(env).session(new Request("https://game.test/", { headers: { Cookie: cookie } })))?.address ?? null,
      // A wallet session of the game for an address (the press's "same account" and "Switch to <name>?" cases).
      sessionFor: async (address) => (await playerSignin(env).signIn(site, address, "wallet")).split(";")[0]!,
    };
    return harness;
  }))
    it(`${c.rule} ${c.name}`, c.run);
});
