// The Content Security Policy's frames (src/shared/security.ts): Nanoterra's friends window may be framed, and it is the site that the kit's friends panel
// frames (another one would leave the window empty). Nothing else comes from there, and no site may frame the game.
import { NANOTERRA_SITE } from "@nano133/nanoterra/connect";
import { describe, expect, it } from "vitest";
import { CONTENT_SECURITY_POLICY, headersFile, NANOTERRA_ORIGIN, TURNSTILE_ORIGIN } from "../src/shared/security";

describe("the Content Security Policy's frames", () => {
  it("lets Nanoterra's friends window be framed (and nothing else), and keeps the game itself out of every frame", () => {
    const rules = new Map(CONTENT_SECURITY_POLICY.split("; ").map((r) => [r.split(" ")[0], r.split(" ").slice(1)]));
    expect(NANOTERRA_ORIGIN).toBe("https://nanoterra.party");
    expect(NANOTERRA_ORIGIN).toBe(NANOTERRA_SITE);
    expect(rules.get("frame-src")).toEqual([TURNSTILE_ORIGIN, NANOTERRA_ORIGIN]);
    expect(rules.get("frame-ancestors")).toEqual(["'none'"]);
    for (const [kind, sources] of rules) if (kind !== "frame-src") expect(sources.join(" "), kind).not.toContain("nanoterra.party");
    expect(headersFile()).toContain(`  Content-Security-Policy: ${CONTENT_SECURITY_POLICY}\n`);
  });
});
