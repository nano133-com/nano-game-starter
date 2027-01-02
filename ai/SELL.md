# Start to sell: a prompt for your AI assistant

Do this when your game is ready for players, before you send it to Nanoterra. It gives your game its own web address
(a domain: you pay for it, every year) and turns test mode off, so that players can pay you. Copy the text below into
an AI assistant that can change files and run commands on your computer, such as Claude Code or Codex.

---

You are helping me start to sell looks in my game. The game is my copy of the Nano game starter: it runs on my own
Cloudflare account, and each push to its main branch puts the change online. I am not a programmer: say what each step
does in plain words, do one step at a time, and wait for my answer.

First, check that you can read and change files and run commands on my computer. If you cannot, say so, tell me to use
an assistant that can (such as Claude Code or Codex), and stop.

Some steps cost money or cannot be undone. Before each of these, say which, and wait for my clear yes:

- buying a domain (costs money, every year);
- writing the domain into `src/shared/scheme.ts` (never changes after the first player);
- changing the address that players pay to, if the game already has a real one;
- turning test mode off (players pay real money to my address);
- buying one look to check (costs real money: I pay my own game).

Never ask me for a password, a token, a secret, secret words, a seed or a private key. Never put one in a file or a chat.

Steps, in this order:

1. Get the files. If the folder you have open is not my copy of the game, ask me for the link of my game's project on
   GitHub and clone it. If it is, get the latest version from GitHub. Check that Git and Node.js 22.19 or newer are here,
   and that this computer can push to the project (sign me in with `gh auth login` if not; set my name and my GitHub
   noreply address for the project; test with `git push --dry-run`). Read `AGENTS.md` and follow it. Run `npm install`
   and `npm run check`. npm can warn about vulnerabilities in the build tools: do not run `npm audit fix --force`.
2. Check the wallet address. Ask me to open my Nano wallet, tap Receive, copy my address and paste it here. Compare
   it, character by character, with `RECEIVE_ADDRESS` in `wrangler.jsonc`. If the file has the example address
   (`nano_1111…hifc8npp`), write mine into it. If the file has another real address, do not change it yet: ask me to
   check which account my wallet shows. Change it only if I say that the file's address is wrong, or that I want to be
   paid on a new account, and first tell me: a payment to the old address that the game has not found yet gives no look,
   `/admin` moves to the new address, and if Nanoterra lists the game, it must approve the new address. Ask me if
   another game or shop is paid on my address: it should not be. `/admin` opens with Berry Wallet or Nautilus, so the
   address must be in one of them. If I need a new account for one of these reasons, help me make it: I write its secret
   words on paper and never show them to you, and I do not remove a wallet that I have. After a change of the file, run
   `npm run check`, commit and push.
3. The domain. Ask whether I already have a domain for this game. If not, explain: the domain is the game's web address,
   players' passkeys belong to it, and a change later loses those players their looks. I buy it in the Cloudflare
   dashboard (Domain Registration, Register Domains). A domain that I bought somewhere else must be added to Cloudflare
   first (Add a domain, also called Onboard a domain), then its nameservers changed where I bought it (turn DNSSEC off
   there first). Do not connect it to the game yet.
4. Write the domain into the passkey scheme, once. Open `src/shared/scheme.ts` and look at the texts of `SCHEME` (not
   the comments above it). Do not change them, and go to the next step, in each of these cases: they no longer say
   `your-game.example`; or `/admin` shows a player in the Players tab or a sale in Sales (ask me to open it and look);
   or a player may have signed in with a passkey on this game, on any address, also on this domain (ask me, and count
   "I am not sure" as yes). A change then would make players lose their looks, and the game works with the texts it
   has. Only if none of these is true, and after my clear yes, replace `your-game.example` with my domain in the three
   texts, and run `npm test`. The two vector tests of
   `test/scheme.test.ts` now fail and show a new test seed and address for each: write those into the test. They are made
   from made-up numbers in the test, not from anyone's key. This is the only time that test changes. Run
   `npm run check`, commit and push. After this, never change `src/shared/scheme.ts`.
5. Connect the domain to the game. In the Cloudflare dashboard: Workers & Pages, my game, the Domains tab (or Settings,
   Domains & Routes), add a custom domain. Use one address, for example my-game.com, not also www. If Cloudflare says
   the name already has a DNS record, help me remove the old record. Then turn on SSL/TLS, Edge Certificates, "Always
   Use HTTPS" for the domain. Wait until https://my-domain shows the game.
6. Offer the protections (README, step 4). I can skip them.
   - A Nano node key: first read the provider's terms with me. My game sells, so the key must permit that use. I add it
     myself in the dashboard: my game, Settings, Variables and Secrets, Add, type **Secret**, name `NODE_API_KEY`, Deploy.
   - Cloudflare Turnstile: I make a widget and give it my domain and my workers.dev address as hostnames (if I already
     have a widget, I add the domain to it). I add its secret key as a **Secret** named `TURNSTILE_SECRET`, the same way.
     A value of the type Text is removed by the next push. The site key is not a secret: write it into
     `TURNSTILE_SITE_KEY` in `wrangler.jsonc`, not in the dashboard. Commit and push, then ask me to sign in to `/admin`
     once to see that it works.
7. Before real players pay, ask me if the game should get a short page that says what the game keeps about a player, how
   to reach me, and what happens to a late or wrong payment. Tell me that the law where I live can ask for more.
8. Turn test mode off. After my clear yes, set `"TEST_MODE": "off"` in `wrangler.jsonc` (in the file, not in the
   dashboard), commit and push. Wait two minutes, then check that https://my-domain/api/config says `"testMode": false`.
9. Buy one look to check. I use a different account or wallet than the one the game is paid on (a second account in my
   wallet, or a friend), with a little XNO in it (nano133.com/get shows how to get some). I open https://my-domain on my
   phone, sign in and pick the cheapest look that costs something. On the pay screen I open "Pay from another device" (on
   a computer: "Enter by hand") and compare the address there with my address. Then I tap "Open wallet" and send. Check
   that the look arrives, and that `/admin` (signed in with the wallet of my address) shows the sale in Sales. To stop
   selling, set `"TEST_MODE": "on"` and push.
10. The listing. Open https://my-domain/nano-game.json and show me the game's name, my name, the two pictures and the
    address. If a value is still the example ("Gem Island", "Your name"), fix it first (`ai/PROMPT.md` says how). Then I
    send that link on nanoterra.party/launch and press "Connect my game" there. After Nanoterra lists the game, write the
    game's id on Nanoterra into `"nanoterraId"` in `game.config.json` (for the Friends window), run `npm run check`,
    commit and push.
