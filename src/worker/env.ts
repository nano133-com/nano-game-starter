// What the Worker gets from Cloudflare: the database, the settings (wrangler.jsonc "vars") and the secrets.

import { validAddress } from "@nano133/signin/verify";

export interface Env {
  DB: D1Database;
  /** The creator's own Nano address: payments go here, and only it can open /admin. */
  RECEIVE_ADDRESS?: string;
  /** "on" keeps test mode even with a real address. */
  TEST_MODE?: string;
  TURNSTILE_SITE_KEY?: string;
  /** Secret. */
  TURNSTILE_SECRET?: string;
  /** Secret: a free Nanswap Nodes API key. Payments are checked there first. */
  NODE_API_KEY?: string;
  /** Optional: public Nano node addresses, separated by commas, instead of the built-in list. */
  NANO_NODES?: string;
  /** The client id that Nanoterra gave this game (the launch page, "Sign in from Nanoterra"). A setting, not a secret. */
  NANOTERRA_CLIENT_ID?: string;
  /**
   * Secret: the client secret that Nanoterra showed once (`ns_` and 43 characters). Add it with `npx wrangler secret put NANOTERRA_SECRET`. A secret
   * of another shape (a placeholder) makes the four /nanoterra/ routes answer "set up wrong" (500); none at all, "not set up" (503).
   */
  NANOTERRA_SECRET?: string;
  /** Optional: this game's repository on GitHub as "owner/name", so the Shelf screen in /admin can link to looks.json. A setting, not a secret. */
  GITHUB_REPO?: string;
  /**
   * Leave it out: the sign-in goes to https://nanoterra.party. A test names a stand-in on this computer (localhost, 127.0.0.1 or [::1]); the way back
   * to Nanoterra's site before 2026-12 is "https://nano133.com" (the sign-in only). Anything else is "not set up".
   */
  NANOTERRA_ORIGIN?: string;
}

/** The address that belongs to nobody (its key is all zeros): the example in wrangler.jsonc. */
export const EXAMPLE_ADDRESS = "nano_1111111111111111111111111111111111111111111111111111hifc8npp";

/** The creator's address when it is a real one, else null. (The shop checks it the same way: without one, every pay screen is in test mode.) */
export function receiveAddress(env: Env): string | null {
  const a = (env.RECEIVE_ADDRESS ?? "").trim().toLowerCase().replace(/^xrb_/, "nano_");
  if (!a || a === EXAMPLE_ADDRESS) return null;
  // validAddress checks the shape and the checksum (from @nano133/signin).
  return validAddress(a) ? a : null;
}

/**
 * An optional setting (GITHUB_REPO; the shop and the Nanoterra sign-in read their own the same way): its value without spaces
 * around it, or undefined when it is not set. The "Deploy to Cloudflare" setup page needs a value in every
 * field, so "none", "skip", "off" and "-" (in any case) also mean "not set".
 */
export function setting(v?: string): string | undefined {
  const s = (v ?? "").trim();
  return s && !/^(none|skip|off|-)$/i.test(s) ? s : undefined;
}

/** The game's GitHub repository as "owner/name", or null when it is not set or not shaped like one. */
export function githubRepo(env: Env): string | null {
  const r = setting(env.GITHUB_REPO);
  return r && /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/.test(r) ? r : null;
}
