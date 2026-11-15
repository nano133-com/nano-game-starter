// The cookies of Sign in from Nanoterra: the package's reader and names (@nano133/nanoterra/connect, which src/worker/nanoterra.ts mounts). A name
// is compared exactly. A cookie whose name only LOOKS like a prefixed name to a reader (a Unicode space in front of "__Host-...") is another cookie
// to a browser, and a sibling subdomain can set it: it must never pass for the real one. The package's conformance suite (C3, F3) checks a
// no-break space and the case; these are the starter's wider list.
import { localDev, readCookie, setCookie } from "@nano133/nanoterra/connect";
import { describe, expect, it } from "vitest";

// Not a `Request`: Node's own Request refuses a header with a character above U+00FF, but workerd decodes the Cookie header as UTF-8 and the reader sees it.
const req = (header: string, url = "https://game.test/") => ({ url, headers: { get: (k: string) => (k.toLowerCase() === "cookie" ? header : null) } }) as unknown as Request;
const LOCAL = "http://127.0.0.1:8787/";

describe("the sign-in cookies", () => {
  it("are found by their exact name, with spaces and tabs around", () => {
    expect(readCookie(req("a=1; nanoterra-state=abc;  b=2", LOCAL), "nanoterra-state")).toBe("abc");
    expect(readCookie(req(" \tnanoterra-state \t=\t abc \t; b=2", LOCAL), "nanoterra-state")).toBe("abc");
    expect(readCookie(req("a=1; __Host-nanoterra-state=abc"), "nanoterra-state")).toBe("abc");
    expect(readCookie(req("a=1"), "nanoterra-state")).toBeNull();
    expect(readCookie(new Request("https://game.test/"), "nanoterra-state")).toBeNull();
  });

  it("do not take a Unicode space, a zero-width mark or another look-alike for part of the name", () => {
    for (const lead of [" ", " ", " ", "　", "﻿", "​"]) {
      expect(readCookie(req(`${lead}__Host-nanoterra-state=evil`), "nanoterra-state"), JSON.stringify(lead)).toBeNull();
      expect(readCookie(req(`${lead}__Host-nanoterra-pending=evil`), "nanoterra-pending"), JSON.stringify(lead)).toBeNull();
      expect(readCookie(req(`${lead}nanoterra-state=evil; nanoterra-state=real`, LOCAL), "nanoterra-state"), JSON.stringify(lead)).toBe("real");
    }
  });

  it("have the __Host- prefix everywhere but a local dev server, and the plain name is read only there", () => {
    // https (the live game), and plain http that reached a real host (a link to http://, which a network or a sibling subdomain could feed a plain cookie).
    for (const url of ["https://mygame.example/", "https://game.test/", "http://mygame.example/", "http://game.test/", "http://127.0.0.1.example/", "http://localhost.evil.test/"]) {
      const r = new Request(url);
      expect(localDev(r), url).toBe(false);
      expect(setCookie(r, "nanoterra-state", "v", 600), url).toBe("__Host-nanoterra-state=v; Path=/; Max-Age=600; HttpOnly; SameSite=Lax; Secure");
      expect(readCookie(req("nanoterra-state=planted", url), "nanoterra-state"), url).toBeNull();
      expect(readCookie(req("nanoterra-state=planted; __Host-nanoterra-state=own", url), "nanoterra-state"), url).toBe("own");
    }
    // A local dev server on this computer (a browser refuses a Secure cookie on plain http).
    for (const url of ["http://localhost:8787/", LOCAL, "http://[::1]:8787/"]) {
      const r = new Request(url);
      expect(localDev(r), url).toBe(true);
      expect(setCookie(r, "nanoterra-state", "v", 600), url).toBe("nanoterra-state=v; Path=/; Max-Age=600; HttpOnly; SameSite=Lax");
      expect(readCookie(req("nanoterra-state=own", url), "nanoterra-state"), url).toBe("own");
    }
    // https on localhost is not plain http: the prefix.
    expect(localDev(new Request("https://localhost:8787/"))).toBe(false);
  });

  it("skip a value that is not valid percent-coding instead of failing", () => {
    expect(readCookie(req("nanoterra-state=%E0%A4%A; nanoterra-state=ok", LOCAL), "nanoterra-state")).toBe("ok");
    expect(readCookie(req("nanoterra-state=%E0%A4%A", LOCAL), "nanoterra-state")).toBeNull();
  });
});
