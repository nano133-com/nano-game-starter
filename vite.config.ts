import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { defineConfig, type Plugin } from "vite";
import { CONFIG } from "./src/shared/config.ts";
import { headersFile } from "./src/shared/security.ts";

/** Writes dist/client/_headers from src/shared/security.ts, so the game's files get the Worker's headers. */
function securityHeadersFile(): Plugin {
  return {
    name: "security-headers-file",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "_headers", source: headersFile() });
    },
  };
}

/**
 * Writes dist/client/nanoterra-kit.css: the package's stylesheet of the Sign in from Nanoterra screens (@nano133/nanoterra/connect/style.css), as it
 * is in the installed version. The screens link it first and public/nanoterra.css (the game's own tokens) after it (src/worker/nanoterra.ts). The
 * game keeps no copy of it in the repository: a new kit version brings its own.
 */
function nanoterraKitCss(): Plugin {
  return {
    name: "nanoterra-kit-css",
    generateBundle() {
      const file = createRequire(import.meta.url).resolve("@nano133/nanoterra/connect/style.css");
      this.emitFile({ type: "asset", fileName: "nanoterra-kit.css", source: readFileSync(file, "utf8") });
    },
  };
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Puts the game's name and line from game.config.json into the pages. */
function gameText(): Plugin {
  return {
    name: "game-text",
    transformIndexHtml: (html) => html.replaceAll("%GAME_NAME%", escapeHtml(CONFIG.name)).replaceAll("%GAME_LINE%", escapeHtml(CONFIG.line)),
  };
}

export default defineConfig({
  plugins: [gameText(), securityHeadersFile(), nanoterraKitCss()],
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
    target: "es2022",
    // A warning, not a limit: keep the first load small for phones.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: { game: "index.html", admin: "admin.html" },
    },
  },
});
