// The cookie reader (src/worker/http.ts): a name is compared exactly. A cookie whose name only LOOKS like a prefixed name to this reader
// (a Unicode space in front of "__Host-session") is another cookie to a browser, and a sibling subdomain can set it: it must never pass
// for the real one.
import { describe, expect, it } from "vitest";
import { cookie, localDev, readCookie, setCookie } from "../src/worker/http";

// Not a `Request`: Node's own Request refuses a header with a character above U+00FF, but workerd decodes the Cookie header as UTF-8 and the reader sees it.
const req = (header: string, url = "https://game.test/") => ({ url, headers: { get: (k: string) => (k.toLowerCase() === "cookie" ? header : null) } }) as unknown as Request;

describe("cookie()", () => {
  it("finds a cookie by its exact name, with spaces and tabs around", () => {
    expect(cookie(req("a=1; session=abc;  b=2"), "session")).toBe("abc");
    expect(cookie(req("session=abc"), "session")).toBe("abc");
    expect(cookie(req(" \tsession \t=\t abc \t; b=2"), "session")).toBe("abc");
    expect(cookie(req("a=1"), "session")).toBeNull();
    expect(cookie(new Request("https://game.test/"), "session")).toBeNull();
  });

  it("does not take a Unicode space, a zero-width mark or another look-alike for part of the name", () => {
    for (const lead of ["\u00a0", "\u2000", "\u2009", "\u3000", "\ufeff", "\u200b"]) {
      expect(cookie(req(`${lead}__Host-session=evil`), "__Host-session"), JSON.stringify(lead)).toBeNull();
      expect(cookie(req(`${lead}session=evil; session=real`), "session"), JSON.stringify(lead)).toBe("real");
      expect(readCookie(req(`${lead}__Host-session=evil`), "session"), JSON.stringify(lead)).toBeNull();
    }
  });

  it("the sign-in cookies have the __Host- prefix everywhere but a local dev server, and the plain name is read only there", () => {
    // https (the live game), and plain http that reached a real host (a link to http://, which a network or a sibling subdomain could feed a plain cookie).
    for (const url of ["https://mygame.example/", "https://game.test/", "http://mygame.example/", "http://game.test/", "http://127.0.0.1.example/", "http://localhost.evil.test/"]) {
      const r = new Request(url);
      expect(localDev(r), url).toBe(false);
      expect(setCookie(r, "nanoterra-state", "v", 600), url).toBe("__Host-nanoterra-state=v; Path=/; Max-Age=600; HttpOnly; SameSite=Lax; Secure");
      expect(readCookie(req("nanoterra-state=planted", url), "nanoterra-state"), url).toBeNull();
      expect(readCookie(req("nanoterra-state=planted; __Host-nanoterra-state=own", url), "nanoterra-state"), url).toBe("own");
    }
    // A local dev server on this computer (a browser refuses a Secure cookie on plain http).
    for (const url of ["http://localhost:8787/", "http://127.0.0.1:8787/", "http://[::1]:8787/"]) {
      const r = new Request(url);
      expect(localDev(r), url).toBe(true);
      expect(setCookie(r, "nanoterra-state", "v", 600), url).toBe("nanoterra-state=v; Path=/; Max-Age=600; HttpOnly; SameSite=Lax");
      expect(readCookie(req("nanoterra-state=own", url), "nanoterra-state"), url).toBe("own");
    }
    // https on localhost is not plain http: the prefix.
    expect(localDev(new Request("https://localhost:8787/"))).toBe(false);
  });

  it("skips a value that is not valid percent-coding instead of failing", () => {
    expect(cookie(req("session=%E0%A4%A; session=ok"), "session")).toBe("ok");
    expect(cookie(req("session=%E0%A4%A"), "session")).toBeNull();
  });
});
