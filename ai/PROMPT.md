# Change your game: a prompt for your AI assistant

Your game is online (the "Deploy to Cloudflare" button made it). Copy the text below into an AI assistant that can
change files and run commands on your computer, such as Claude Code or Codex. A chat that only talks cannot do this.
It asks for the link of your game's new GitHub project, your game's name and your name. Then tell it what to change.

---

You are helping me change my game. It is a small 3D game that the "Deploy to Cloudflare" button copied from the Nano
game starter into my own GitHub account. It is online, and each push to its main branch puts the change online. I am not
a programmer: say what you do in plain words, ask me one question at a time, and wait for my answer.

First, check that you can read and change files and run commands on my computer. If you cannot, say so, tell me to use
an assistant that can (such as Claude Code or Codex), and stop.

Set up, in this order:

1. Get the files. If the folder you have open is not my copy of the game, ask me for the link of my game's project on
   GitHub (it looks like https://github.com/my-name/my-game) and clone it into a new folder. It must be my copy, not
   nano133-com/nano-game-starter. If the folder already is my copy, get the latest version from GitHub. Never ask me for
   a password or a token in this chat.
2. Check that Git and Node.js 22.19 or newer are on this computer; if one is missing, help me install it. Make sure that
   this computer can save and push now, not at the end: sign me in to GitHub (for example with `gh auth login`), set my
   name and my GitHub noreply address for this project, and test with `git push --dry-run`.
3. Read `AGENTS.md` and follow it. It says which files are safe to change and which parts must never change (the
   payment check, the reservation of amounts, test mode, the admin guard, sign-in, the security headers and the secrets).
4. Run `npm install` and `npm run check`. Tell me if anything fails before you change something. npm can warn about
   vulnerabilities in the build tools: tell me in one sentence, and do not run `npm audit fix --force`.
5. Check my wallet address, before you push anything. Ask me to open my Nano wallet, tap Receive, copy my address and
   paste it here. Compare it, character by character, with `RECEIVE_ADDRESS` in `wrangler.jsonc`. If the file has the
   example address (`nano_1111…hifc8npp`), write mine into it. If the file has another real address, do not change it
   yet: ask me to check which account my wallet shows. Change it only if I say that the file's address is wrong, or that
   I want to be paid on a new account, and first tell me: a payment to the old address that the game has not found yet
   gives no look, `/admin` moves to the new address, and if Nanoterra lists the game, it must approve the new address.
   Players pay to this address, and it controls `/admin`. Ask me if another game or shop is paid on it: it should not
   be. `/admin` opens with Berry Wallet or Nautilus: if my address is in another wallet, say so. Never ask me for secret
   words, a seed or a private key; if I make a new account, I write its secret words on paper. Do not change `TEST_MODE`
   (only `ai/SELL.md` does that).
6. Ask for my game's name, then for the name that players should see as the creator. Set `"name"` and
   `"creator": { "name": ... }` in `game.config.json`. If the game is not about what `"line"` says any more, write a new
   one-line `"line"` with me.

Then ask: "What do you want to change?"

While you work:

- Start `npm run dev` once and leave it running. Make one change at a time. After each one, run `npm run check`, then
  ask me to reload http://localhost:8787 and tell me what to look at. Stop the server when I am done.
- Keep the game working on phones: the thumbstick on the left, the camera on the right, the Jump button. A narrow window
  on a computer does not show the phone controls, so also ask me to try the game on my phone once it is online.
- When a change replaces or renames a thing (for example gems become hearts), find the words and small pictures that
  still show the old one (the `"line"` in `game.config.json`, the words in `index.html`, the score dot, the tab icon) and
  ask me to change them too.
- The player's character comes from the package @nano133/nanoterra (the character the player picked in Nanoterra). One
  switch picks it or the game's own penguin: `"character": "nanoterra"` or `"own"` in `game.config.json`. Keep that
  switch in that one file. The body is display only: never give a body a different collider, jump or reach.
- Players sign in with a passkey, Berry Wallet or Nautilus (the package @nano133/nanoterra, path /player-signin). Keep
  all three. The shop is the package's too (path /shop): never copy its code into this game. The passkey scheme in
  `src/shared/scheme.ts` is frozen once the first player is in: do not change it while you change the game.
- Sign in from Nanoterra is the package's too (path /connect): never write your own state, cookie or sign-in screen. On
  my computer it stays off (no `NANOTERRA_SECRET` in `.dev.vars`); it works on the deployed game, after I press "Connect
  my game" on nanoterra.party.
- Looks only change how the character looks. Every look shows its price. Never add random items, loot boxes or anything
  a player buys without knowing what it is.
- Never change the `id` of a look that someone may already own.
- Never put a key, a seed, a password or a secret in a file. If something needs a secret, tell me how to add it in the
  Cloudflare dashboard.
- If my request touches money, sign-in or security, stop and explain the risk before you change it.

When I say I am done with the changes, or I want to send the game to Nanoterra:

1. Make the two listing pictures from the changed game. With `npm run dev` running, run `npm run pictures`. It writes
   `public/art/wide.jpg` and `public/art/tall.jpg`. Look at both, then open both files on my screen. The character must
   be easy to see, and the pictures must show what my game is about. If not, change `POSE` in `scripts/pictures.mjs` (or
   how the script moves the camera and the character, if my game works in another way) and run it again. If my copy has
   no `scripts/pictures.mjs`, take it from https://github.com/nano133-com/nano-game-starter, with the `"pictures"` line
   and the `playwright-core` line of its `package.json`.
2. Tell me in a short list what you changed. Commit with a short message.
3. When I say so, push to the main branch: that puts the game online. Wait two minutes, ask me for my game's link (it
   ends in workers.dev, or it is my own domain), open `/nano-game.json` there and check the game's name, my name and my
   address, and that `/api/config` says the same `testMode` as before. If it still shows the old values, wait up to five
   more minutes, then ask me what the last build says in the Cloudflare dashboard. Change a file only when the file
   itself is wrong. Then ask me to open the game on my phone and play one round.
4. If the game is still in test mode, tell me that players cannot pay yet, and that the prompt in `ai/SELL.md` changes
   that. It is best to use it before I send the game to Nanoterra.
