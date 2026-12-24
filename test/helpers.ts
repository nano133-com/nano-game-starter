// Test helpers. No real network and no real money: a real D1 database (SQLite in workerd, through
// Miniflare), a mock Nano node on 127.0.0.1, and keys made in each test run.

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { ed25519 } from "@noble/curves/ed25519.js";
import { eddsa } from "@noble/curves/abstract/edwards.js";
import { blake2b } from "@noble/hashes/blake2.js";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import * as nanoNs from "nanocurrency-web";
import { SESSION_DAYS } from "@nano133/nanoterra/player-signin";
import { ADMIN_SESSION_MS, adminKey } from "@nano133/nanoterra/admin-signin";

const MIGRATIONS = ["0001_init.sql", "0002_wallet_apps.sql", "0003_nanoterra.sql", "0004_nanoterra_record.sql", "0005_admin_logins.sql", "0006_signin_scope.sql", "0007_friends.sql", "0008_player_signin.sql", "0009_admin_passkeys.sql", "0010_plays.sql"];

/** Runs files of migrations/ on a database, in the order given. */
export async function migrate(db: D1Database, files: string[]): Promise<void> {
  for (const file of files) {
    const sql = readFileSync(`migrations/${file}`, "utf8").replace(/--[^\n]*/g, "");
    for (const stmt of sql.split(";")) if (stmt.trim()) await db.prepare(stmt).run();
  }
}

/** A fresh D1 database with the game's tables: the files of MIGRATIONS, in order (or only the files given). */
export async function makeDb(files: string[] = MIGRATIONS): Promise<{ db: D1Database; close: () => Promise<void> }> {
  // Miniflare 5 (the one in wrangler 4.149) reads its older option form through convertV4MiniflareOptions.
  const mf = new Miniflare(
    convertV4MiniflareOptions({ modules: true, compatibilityDate: "2026-10-01", script: "export default { fetch() { return new Response('') } }", d1Databases: { DB: `test-${randomUUID()}` } }),
  );
  const db = (await mf.getD1Database("DB")) as unknown as D1Database;
  await migrate(db, files);
  return { db, close: () => mf.dispose() };
}

/**
 * A session row as the game's two sign-ins write it, and the cookie's token: the player's (scope "play", the package's: the token's plain SHA-256,
 * 30 days) or the admin's (scope "admin", the package's admin sign-in: the SHA-256 of "admin:" and the token, one day). `via` is written as given (a test
 * may write a word the game never writes).
 */
export async function createSession(db: D1Database, address: string, now: number, via: string, scope: "play" | "admin" = "play"): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const key = scope === "admin" ? await adminKey(token) : createHash("sha256").update(token).digest("hex");
  const life = scope === "admin" ? ADMIN_SESSION_MS : SESSION_DAYS * 86_400_000;
  await db.prepare("INSERT INTO sessions (id_hash, address, created_at, expires_at, via, scope) VALUES (?, ?, ?, ?, ?, ?)").bind(key, address, now, now + life, via, scope).run();
  return token;
}

// ---- keys: made fresh in the test, never a real wallet ----

const nanoWeb = ((nanoNs as unknown as { default?: typeof nanoNs }).default ?? nanoNs) as typeof nanoNs;

/** A new random Nano account for this test run only. */
export function testAccount(): { address: string; privateKey: string } {
  const a = nanoWeb.wallet.legacyAccounts(randomBytes(32).toString("hex"), 0, 0)[0]!;
  return { address: a.address, privateKey: a.privateKey };
}

const clamp = (b: Uint8Array) => {
  b[0]! &= 248;
  b[31]! &= 127;
  b[31]! |= 64;
  return b;
};
const nanoEd = eddsa(ed25519.Point, (m: Uint8Array) => blake2b(m, { dkLen: 64 }), { adjustScalarBytes: clamp });

/** Signs bytes as a Nano wallet signs a block hash (Ed25519 with BLAKE2b), the way Berry Wallet signs its sign-in. */
export function signBytes(privateKey: string, bytes: Uint8Array): string {
  return Buffer.from(nanoEd.sign(bytes, Buffer.from(privateKey, "hex"))).toString("hex").toUpperCase();
}

/** What Berry Wallet posts for a request it read: the exact text, signed over its SHA-256. */
export function berryAnswer(request: Record<string, string>, account: { address: string; privateKey: string }, message: string) {
  const digest = new Uint8Array(createHash("sha256").update(message, "utf8").digest());
  return { protocol: "nano-signin-v1", requestId: request.requestId, address: account.address, signatureType: "nano-ed25519-blake2b-sha256", message, signature: signBytes(account.privateKey, digest) };
}

type Account = { address: string; privateKey: string };

/** The JSON inside a nanoauth: link: what Nautilus reads (its label, the site's address, where to post). */
export const nanoauthItem = (link: string): { label: string; message: string; account: string; method: { type: string; url: string } } =>
  JSON.parse(Buffer.from(link.replace(/^nanoauth:/, ""), "base64url").toString("utf8"));

/** What Nautilus posts: "<seconds>:<label>:<site address>", signed over its UTF-8 bytes as a block hash is signed. */
export function nautilusAnswer(item: { label: string; account: string }, account: Account, nowMs = Date.now()) {
  const formatted = `${Math.floor(nowMs / 1000)}:${item.label}:${item.account}`;
  const bytes = new Uint8Array(Buffer.from(formatted, "utf8"));
  return { account: account.address, signature: signBytes(account.privateKey, bytes), signed: Buffer.from(formatted, "utf8").toString("hex"), formatted, message: "x", label: item.label };
}

/** The text to sign and the answer address in a NanChat link (each URL-encoded once, as NanChat's page builds it). */
export function nanauthOf(link: string): { message: string; url: string } {
  const m = /[?&]message=([^&]*)&url=(.*)$/.exec(link);
  if (!m) throw new Error(`not a NanChat link: ${link}`);
  return { message: decodeURIComponent(m[1]!), url: decodeURIComponent(m[2]!) };
}

/** What NanChat's relay posts: the account, and the text signed with "Signed Message: " in front (the library's sign()). */
export const nanchatAnswer = (message: string, account: Account) => ({ account: account.address, signature: nanoWeb.tools.sign(account.privateKey, `Signed Message: ${message}`), message });

export const hash64 = () => randomBytes(32).toString("hex").toUpperCase();

// ---- a mock Nano node ----

export type Send = { hash: string; from: string; to: string; amount: string; seenMs: number; confirmed: boolean; received?: boolean };
export type NodeMode = "ok" | "down" | "http500" | "error" | "slow" | "garbage";

/** A Nano node on 127.0.0.1 that answers receivable, account_history and block_info from a list of sends. */
export class MockNode {
  server: Server;
  url = "";
  mode: NodeMode = "ok";
  sends: Send[] = [];
  calls: { action: string; headers: IncomingMessage["headers"] }[] = [];

  constructor() {
    this.server = createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const call = JSON.parse(body || "{}");
        this.calls.push({ action: call.action, headers: req.headers });
        if (this.mode === "down") return req.socket.destroy();
        if (this.mode === "slow") return setTimeout(() => res.end("{}"), 3000);
        if (this.mode === "http500") return res.writeHead(500).end("oops");
        if (this.mode === "garbage") return res.writeHead(200).end("<html>");
        res.setHeader("Content-Type", "application/json");
        if (this.mode === "error") return res.end(JSON.stringify({ error: "Internal server error" }));
        res.end(JSON.stringify(this.answer(call)));
      });
    });
  }

  async start() {
    await new Promise<void>((ok) => this.server.listen(0, "127.0.0.1", ok));
    const addr = this.server.address();
    this.url = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`;
    return this;
  }

  stop() {
    return new Promise<void>((ok) => this.server.close(() => ok()));
  }

  answer(call: Record<string, string>): unknown {
    if (call.action === "receivable") {
      const list = this.sends.filter((s) => s.to === call.account && !s.received && BigInt(s.amount) >= BigInt(call.threshold ?? "1"));
      if (!list.length) return { blocks: "" };
      return { blocks: Object.fromEntries(list.map((s) => [s.hash, call.source === "true" ? { amount: s.amount, source: s.from } : s.amount])) };
    }
    if (call.action === "account_history") {
      const list = this.sends.filter((s) => s.to === call.account && s.received);
      if (!list.length) return { error: "Account not found" };
      return { account: call.account, history: list.map((s) => ({ type: "state", subtype: "receive", account: s.from, amount: s.amount, link: s.hash, hash: hash64(), local_timestamp: String(Math.floor(s.seenMs / 1000) + 5), confirmed: "true" })) };
    }
    if (call.action === "block_info") {
      const s = this.sends.find((x) => x.hash === call.hash);
      if (!s) return { error: "Block not found" };
      return {
        block_account: s.from,
        amount: s.amount,
        local_timestamp: String(Math.floor(s.seenMs / 1000)),
        confirmed: s.confirmed ? "true" : "false",
        subtype: "send",
        contents: { type: "state", account: s.from, link_as_account: s.to },
      };
    }
    return { error: "Unknown command" };
  }
}
