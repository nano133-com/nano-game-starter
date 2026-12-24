// What a player paid for, on this game's own Worker and database. A payment is found after the buyer closed the page, and a
// change of the database keeps every purchase. No real network and no real money: a real D1 database (SQLite in workerd,
// through Miniflare) and a mock Nano node on 127.0.0.1.

import { readdirSync } from "node:fs";
import { describe, expect, it, onTestFinished } from "vitest";
import looks from "../looks.json";
import type { Env } from "../src/worker/env";
import worker from "../src/worker/index";
import { shopOf } from "../src/worker/player";
import { Browser } from "./api";
import { createSession, hash64, makeDb, migrate, MockNode, testAccount } from "./helpers";

const PAID = looks.find((l) => l.priceUsd > 0)!;

/**
 * The database's files on the day this test was written. Every other file of migrations/ runs AFTER the purchase below, as
 * it does on a live game. Do not add a new file to this list: the test finds it by itself.
 */
const FIRST_FILES = ["0001_init.sql", "0002_wallet_apps.sql", "0003_nanoterra.sql", "0004_nanoterra_record.sql", "0005_admin_logins.sql", "0006_signin_scope.sql", "0007_friends.sql", "0008_player_signin.sql", "0009_admin_passkeys.sql", "0010_plays.sql"];

describe("a player who paid and closed the page", () => {
  it("gets the look from the timed job", async () => {
    const { db, close } = await makeDb();
    const node = await new MockNode().start();
    onTestFinished(async () => {
      await node.stop();
      await close();
    });
    // A live game, with addresses of this test run only.
    const payee = testAccount().address;
    const buyer = testAccount().address;
    const env = { DB: db, RECEIVE_ADDRESS: payee, TEST_MODE: "off", NANO_NODES: node.url } as Env;
    await shopOf(env).store.saveRate({ usd: 1, sources: ["test"], at: Date.now() });
    const browser = new Browser();
    browser.jar.set("session", await createSession(db, buyer, Date.now(), "wallet"));
    const order = await browser.call(env, "/api/orders", { body: { lookId: PAID.id } });
    expect(order.status).toBe(201);
    // The payment arrives, and the buyer's page asks for nothing more.
    node.sends.push({ hash: hash64(), from: buyer, to: payee, amount: order.body.amount, seenMs: Date.now(), confirmed: true });

    // The timed job runs ("crons" in wrangler.jsonc). Cloudflare is sure to finish only the work that was handed to waitUntil.
    const work: Promise<unknown>[] = [];
    const ctx = { waitUntil: (p: Promise<unknown>) => void work.push(p), passThroughOnException: () => {} } as unknown as ExecutionContext;
    await worker.scheduled({} as ScheduledController, env, ctx);
    await Promise.all(work);

    expect(await shopOf(env).owned(buyer)).toEqual([PAID.id]);
  });
});

describe("a change of the database", () => {
  it("keeps the look and the paid round that a player bought", async () => {
    const { db, close } = await makeDb(FIRST_FILES);
    onTestFinished(close);
    const buyer = testAccount().address;
    // A paid order and its look, as the shop writes them.
    await db
      .prepare("INSERT INTO orders (id, player, look_id, usd, rate, amount, status, created_at, expires_at, hold_until, hash, payer, paid_at) VALUES ('000000000000000000000001', ?1, ?2, '0.25', 1, '250000000000000000000000000000', 'paid', 1, 2, 3, ?3, ?1, 1)")
      .bind(buyer, PAID.id, hash64())
      .run();
    await db.prepare("INSERT INTO owned (player, look_id, order_id, granted_at) VALUES (?, ?, '000000000000000000000001', 1)").bind(buyer, PAID.id).run();
    // A paid round that waits to be played (a game with plays.json), as the shop writes it.
    await db
      .prepare("INSERT INTO orders (id, player, look_id, usd, rate, amount, status, created_at, expires_at, hold_until, hash, payer, paid_at, kind, use_days) VALUES ('000000000000000000000002', ?1, 'extra-round', '0.05', 1, '50000000000000000000000000000', 'paid', 1, 2, 3, ?2, ?1, 1, 'play', 365)")
      .bind(buyer, hash64())
      .run();
    await db.prepare("INSERT INTO credits (order_id, player, play_id, granted_at, expires_at) VALUES ('000000000000000000000002', ?, 'extra-round', 1, ?)").bind(buyer, Date.now() + 86_400_000).run();

    await migrate(db, readdirSync("migrations").filter((f) => f.endsWith(".sql") && !FIRST_FILES.includes(f)).sort());

    const shop = shopOf({ DB: db } as Env);
    expect(await shop.owned(buyer)).toEqual([PAID.id]);
    expect(await shop.store.credits(buyer, Date.now())).toEqual([{ playId: "extra-round", ready: 1 }]);
  });
});
