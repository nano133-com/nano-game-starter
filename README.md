# Nano game starter

A small 3D game that you own and run on your own free Cloudflare account. Players collect gems on an
island. They can buy **looks** for their character (a colour, a hat) and pay you in **Nano (XNO)**,
straight to your own wallet. You change the game with your AI assistant.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/nano133-com/nano-game-starter)

- **Your game, your sales.** The game, the orders and the payments live in your own Cloudflare account.
  Nobody else sees your sales.
- **No keys on the server.** The game only needs your public Nano address. It never holds a seed or a
  private key, so it cannot send money anywhere.
- **Fair looks.** Every look shows its price. Nothing is random, and there are no loot boxes. A look
  never changes a score.
- **Sign in without a password.** A passkey (Face ID, Touch ID or the device PIN, on your own domain) or a Nano wallet app (Berry
  Wallet, Nautilus).
- **Phones first.** A thumbstick on the left, camera on the right. Keyboard and mouse on a computer. A game controller works on
  both.
- **Options and emotes.** An Options key (camera speed, the stick's side, less motion, quality, the Jump key) and Nano Island's
  emote wheel (Wave, Cheer, Dance and eight more) for the Nanoterra character.

## Launch your game in 6 steps

1. **Get a Nano address.** Install [Berry Wallet](https://www.berrywallet.org) on your phone. Tap Receive
   and copy your address (it starts with `nano_`). Each game needs an address of its own: one that
   no other game or shop is paid on. The game finds a payment by its address and its exact amount, so
   it cannot tell which game a payment on a shared address is for.
2. **Click "Deploy to Cloudflare"** (above). Sign in to GitHub and Cloudflare (both are free).
   Cloudflare copies this project into your GitHub account, makes the database, and puts the game
   online. On the setup page, paste your address into `RECEIVE_ADDRESS` and leave the other fields as they are
   (step 4 adds the optional keys later). The button writes your answers into `wrangler.jsonc` of your copy. Change
   these settings there: a value that you change only in the Cloudflare dashboard is replaced at the next push.
3. **Try it in test mode.** Open your game's address (`https://<name>.<you>.workers.dev`). Until you
   set `TEST_MODE` to `off` (step 6), every pay screen says **TEST MODE: DO NOT PAY**. Open `/admin` and sign in with
   the wallet that holds your address: only your own address can open it. The admin login is its own: you can be signed in to
   the game as a player and to `/admin` as the creator at the same time (two cookies). The admin login lasts one day: sign out of `/admin`
   before you share the browser.
4. **Turn on the protections.** In the Cloudflare dashboard (Workers & Pages, your game, Settings,
   Variables and Secrets), add a Nano node API key as the secret `NODE_API_KEY` (for
   example [Nanswap Nodes](https://nanswap.com/nano-node); read the provider's terms first, because some free
   keys are for personal use only, and your game sells). Then make a free
   [Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) widget: add its secret key there as the secret
   `TURNSTILE_SECRET`, and write its site key (it is not a secret) into `TURNSTILE_SITE_KEY` in `wrangler.jsonc`.
   The admin page tells you what is still off. Without a key, the game checks
   payments on public Nano nodes. Optional: also
   [stop an AI crawler that costs you money](#optional-stop-an-ai-crawler-that-costs-you-money).
5. **Make it yours.** Open your copy on GitHub with your AI assistant (Claude Code, Codex, Cursor and
   others). Ask for a new level, new looks or new rules. It reads `AGENTS.md` first. Each change you
   push to GitHub goes live by itself. A ready prompt is in `ai/PROMPT.md`: it also sets your game's name and makes
   your two listing pictures from your game (`npm run pictures`).
6. **Sell, and get listed.** The prompt in `ai/SELL.md` does this step with you. Before your first player, put your game on its own domain and write that domain in
   `src/shared/scheme.ts`, once (see [The shop and the sign-in](#the-shop-and-the-sign-in)). Set `TEST_MODE` to `off`, buy a cheap look yourself, and check `/admin`.
   Your game's listing file is at `https://<your game>/nano-game.json`. Send that address on Nanoterra's launch
   page ([nanoterra.party/launch](https://nanoterra.party/launch)), and Nanoterra lists your game from that file;
   the sale stays with you.

## Optional: stop an AI crawler that costs you money

Some AI crawlers read a site all day, and the site pays for the work. On nano133.com one crawler sent about
99% of all AI crawler requests in a week (1 million requests). Your game's files are free on Cloudflare, so you
save less, but server calls and database reads count toward your plan's limits. This step is optional. It needs a
domain of your own on Cloudflare.

1. In the Cloudflare dashboard, open your domain, then **AI Crawl Control**, then **Metrics**. It lists each
   crawler of the last 7 days with its requests.
2. If one crawler sends most of the requests, block that one. Open **Security**, **Security rules**,
   **Create rule**, **Custom rules**. Name the rule, choose **Edit expression**, and paste
   `(http.user_agent contains "crawler-name")` with the crawler's name, for example `meta-externalagent`.
   Choose **Block**, then **Deploy**. Cloudflare asks you to confirm.
3. Leave the others allowed. AI search and user-request crawlers (for example `OAI-SearchBot`,
   `PerplexityBot`, `ChatGPT-User` and `Claude-User`) are how AI assistants find and describe your game.
   Never block `facebookexternalhit`: it makes the link previews on Facebook and Instagram.

With only a `workers.dev` address you have no domain in your account, so a Cloudflare rule is not possible. Ask
your AI assistant to make the Worker answer 403 to that crawler's name instead. To undo the rule, delete it on the
same page.

## The Looks tab: see and change your looks

Open `/admin` and press the **Looks** tab. It shows each look as a tile with a small picture (your own character in the look, with its hat and its model,
drawn once when the Looks tab opens: `src/client/ui/lookPreview.ts`), its price (and its step on the
[price ladder](https://nano133.com/build/cosmetics), from 1¢ to $1), and what it has sold in your own database. Press
a tile to open its sheet: change a name, a price, a colour or a hat, or press **Duplicate** to copy it. **Add a look** adds one. The page checks every change with
the rules of the looks ladder in [`@nano133/nanoterra`](https://www.npmjs.com/package/@nano133/nanoterra) (path `/looks`): at least one free look, prices with at most 4 decimals (no minimum: $0.005 is half a cent), and **a
look that a player owns stays in the file** (it cannot be removed here).

**The Looks tab changes nothing in your game.** It works on a draft in your browser and sends nothing to the server, nothing to Nanoterra and
nothing to GitHub. The Draft bar says what changed. When you like the draft, press **Copy looks.json** and put the text in `looks.json` in your repository, or press
**Copy for my AI** and give it to your AI assistant. Push to GitHub: your game builds again and the new looks go live. If you set
`GITHUB_REPO` (for example `your-name/your-game`) in `wrangler.jsonc`, the Draft bar also has **Open on GitHub** for `looks.json`. The Looks tab is part of
the admin panel, which comes from the package [`@nano133/nanoterra`](https://www.npmjs.com/package/@nano133/nanoterra) (path `/admin/panel`): the same `/admin` that any Three.js game can mount.
The admin's wallet sign-in comes from the same package (path `/admin-signin`). This game only gives the two what is its own: the owner address, the looks, the
limits and the person check (`src/client/admin.ts`, `src/worker/admin.ts`).

## A look with its own 3D model

A look can carry a small model: a thing in the hand, on the head or on the back. Put the `.glb` in `public/looks/` and name it in one of
three slots of the look:

```json
{ "id": "shovel", "name": "Shovel", "priceUsd": 0.5, "change": { "body": "#f0b429" }, "slots": { "hand": "shovel" } }
```

`"hand": "shovel"` means `public/looks/shovel.glb`, held in the right hand. The game loads the model only when a player wears the look, draws
it in the game's toon light with a thin outline, and frees it when nobody wears it (`src/client/game/worn.ts`). On the Nanoterra character it
hangs on the package's socket (`socket("hand")`), so it follows the hand on every body. The example shovel holds its `grip_R` marker (an empty
node where the right hand holds it) in the hand and points forward, a little down.

`npm test` checks every model in `public/looks` with the package's cosmetic check (`@nano133/nanoterra/model`): for a hand thing at most
3,000 triangles, 1 texture of 512 px, 2 draws and 300 KB, inside 0.96 x 0.68 m, from 1.17 m below its grip to 0.43 m above (the head and the
back have their own sizes). No animation, no armature. The example shovel is 646 triangles, 1 draw and 48 KB, and it passes.

In a run the elbow bends more and would lift a hand thing in front of the face, so the game holds it lower then (`hold` in `worn.ts`). A back
model takes a Critter's tail and a Bee's wings off under it.

## Signing in to /admin

Your wallet opens `/admin` (and, after that, any passkey you link to it: see "Passkeys" below), and **what the wallet signs says so**, so that a link sent to you by a stranger does not look like any sign-in:
Berry Wallet signs the page it signs in to (`URI: https://your-game/admin`: the path names the admin, and there is no query because Berry refuses one) and Nautilus signs a label
(`ADMIN of your-game sign-in ABCD-EFGH from US`, with a line that says when it started and "If you did not start this, do not sign"). **If you are asked to sign in to the admin and you did
not start it yourself, do not sign.** An admin sign-in request lives 2 minutes and works once.

The admin's sign-in is the package's ([`@nano133/nanoterra/admin-signin`](https://www.npmjs.com/package/@nano133/nanoterra)), on its own route `/api/admin-signin` (`/start`,
`/nano/:id` for Berry Wallet, `/nautilus?id=` for Nautilus, `/check`, `/signout`), with its own cookie `admin` (one day). The players sign in on `/api/signin` with the cookie
`session`, so a player's login never opens `/admin`, and the creator can be signed in to the game and to `/admin` as two different people at once. It uses the game's own tables
(`signin_requests` and `sessions`, the rows with `scope = 'admin'`, and `admin_logins`): no table of its own.

The **Sign-ins** part of **Settings** in `/admin` lists the last 10 admin sign-ins (the time, the rough country and a short browser name such as "Chrome on macOS"), and **Sign out everywhere** ends every
admin login in every browser, this one too (two presses). **What is kept, and for how long:** for each admin sign-in the game keeps the time, the country that Cloudflare's country header
gave (two letters, or none) and a short browser name made from fixed lists. It keeps **no address, no IP address and no browser text**. A row is deleted after 30 days (when the next
sign-in is written, and by the clean-up that runs every 10 minutes). The table is `admin_logins`, made by `migrations/0005_admin_logins.sql`, which also adds a `scope` column to `sessions`
(`'admin'` for an admin login) so that "Sign out everywhere" ends the admin logins and no player's. It also ends the admin requests that were started and not collected (a request that
the owner signed a moment ago, or signs a moment later, makes no login), and the sign-in that collects a request writes the delivery and the session in ONE database batch, so a "Sign out
everywhere" can never run between them.

**Passkeys.** After a wallet sign-in, open **Settings** in `/admin` and open the **Passkeys** fold: **Add a passkey** links a passkey (Face ID,
Touch ID or the device PIN) to your address, at most 10. From then on the sign-in of `/admin` has **Use my passkey**, and that passkey opens `/admin`
without the wallet. **A passkey is only a key to `/admin`: your money stays in your wallet.** Only a wallet sign-in can add or remove a passkey; a
passkey's sign-in sees the list and cannot change it. **Remove** ends that passkey's access at its next request, and so does a new `RECEIVE_ADDRESS`
(a link belongs to the address that made it). A passkey you also use to play may be linked too: its player sign-in still opens nothing here.
The passkeys come from the game's passkey scheme (`src/shared/scheme.ts`, the players' one) and belong to one address for good. You can add one on
your `*.workers.dev` address too: it works on that address only, so **add a new one when your game has its own domain**. The links are kept in two
tables of `migrations/0009_admin_passkeys.sql` (`admin_passkeys`: the owner, the passkey's address and when; `admin_once`: each passkey signature,
so that it counts once). `npm run deploy` applies it; on an older copy of the game run `npx wrangler d1 migrations apply DB --remote` once.

**Continue with Nanoterra.** When your game has its client id and secret from Nanoterra (see "Sign in from Nanoterra"), the sign-in of `/admin` has
this key too. It opens `/admin` for the person who is signed in at [nanoterra.party](https://nanoterra.party) as this game's creator, when your
`RECEIVE_ADDRESS` is that account's address or a wallet linked to it. It is for a creator whose Nanoterra account is a passkey: no wallet app is
needed. **It means that your game trusts Nanoterra with `/admin`** (its settings, prices and sales list), **never with your money**. If you do not
want that, take the `nanoterra` line out of `adminSigninOf` in `src/worker/admin.ts`. Such a sign-in lasts one day and cannot add or remove a passkey.

## Sign in from Nanoterra

When your game is listed in Nanoterra, a player who is signed in at nanoterra.party can press Play and arrive here signed in. The
player agrees once, on a card, to send their username, their Nano address and their character to your game. Nothing is sent
otherwise, and a player can turn it off for your game at any time.

How it works (the standard OAuth shape, with a state). Every step is the package's part,
[`@nano133/nanoterra/connect`](https://www.npmjs.com/package/@nano133/nanoterra) (its README, "Nanoterra connect"); `src/worker/nanoterra.ts`
only gives it your game's own session, its table of Nanoterra players and the switch of `/admin`.

1. Nanoterra's Play key sends the player to `/nanoterra/start`. Your Worker makes a random **state** (24 random bytes), keeps it in a cookie of
   that browser (`__Host-nanoterra-state`, 10 minutes) and sends the browser to nanoterra.party with your client id and the state.
2. Nanoterra checks that the player is signed in, an adult, and agreed to play your game. It makes a one-time code (60 seconds, used
   once) **for that state** and sends the browser back to `/nanoterra/callback?code=...&state=...`.
3. The callback accepts the link **only when the state in it is the state in this browser's cookie**. A link that someone else made has a
   state that is not in the victim's cookie, so it is refused before anything is traded. A state works once.
4. Your Worker trades the code for the player's details with a call from the server, using your client id, your client secret and the
   state from the cookie. It then shows a screen: **Sign in as <name>? Continue / Not me**. Only a press of **Continue** makes your game's own session
   for that address. (The screen is a second defence: it also stops a player who presses Continue by mistake from landing in a
   stranger's account without seeing the name.)
5. **The press.** When nanoterra.party's answer says `arrival: "press"` (the player pressed Play for this game in this browser a moment ago),
   there is no screen: with no session here, or a session for the same address, the player goes straight into the game. With a session
   for another account the screen asks **Switch to <name>? Switch / Stay**. Any other answer gets the old screen. Nanoterra sends the field
   only to a game whose start route passed its press probe (the "callback" line of Check my game says "the press field is on").

The package holds these rules for every game that uses it, and `test/connectConformance.test.ts` runs its conformance suite on this game's
Worker: never write your own state, cookie, token call or screen. It is strict where an older copy was not: **Continue and Not me work only
from your game's own page** (a press with no Origin passes only with `Sec-Fetch-Site: same-origin`), **a name with a control or direction
character is refused**, and the answer from nanoterra.party is read up to 32 KB.

The secret never goes to a page. (The one-time code is in the address of the callback request, so your Worker's request log may hold it.
It is already used by then: it works once.)

**The short way: Connect my game** (kit 0.41.0). After your game is online and sent, press **Connect my game** on
[nanoterra.party/launch](https://nanoterra.party/launch). Your game makes its own secret, keeps it in its database (D1)
and sends Nanoterra only a hash of it. You copy nothing, and you need no terminal. Press it again to make a new secret.
`/admin` then offers "Continue with Nanoterra" too (above).

To switch it on by hand instead (a secret set by hand wins):

1. In Nanoterra's launch page ([nanoterra.party/launch](https://nanoterra.party/launch), step 6, after your game is sent), press **Make my secret**. It
   shows the client id and the secret **once**. Save them now: Nanoterra keeps only a one-way code.
2. Put the client id in `NANOTERRA_CLIENT_ID` (`wrangler.jsonc`: a value set only in the dashboard is replaced by the file's `none` at the next deploy). Add the secret with
   `npx wrangler secret put NANOTERRA_SECRET` (never in a file you commit). Paste it exactly as Launch showed it (`ns_` and 43 letters,
   digits, `-` or `_`): any other text (a placeholder, a cut-off copy) makes the four `/nanoterra/` pages say "Nanoterra sign-in is set up
   wrong", and nobody signs in. With no secret at all they say "not set up". Both pages offer Play as a guest.
3. Keep `"signin": "exchange"` in `game.config.json`. Deploy. Nanoterra's check then tries your callback with a bad code (it must be refused) and
   reads your start route (it must set a cookie and redirect to nanoterra.party's authorize address with your client id and a state).

**On your computer** (`npm run dev`), leave `NANOTERRA_SECRET` out of `.dev.vars`: sign-in from Nanoterra then says "not set up" and the
rest of the game works. Nanoterra sends its players to your live game's address, never to your computer, so the real sign-in is tried on the
deployed game. `npm test` checks the whole flow with a stand-in for nanoterra.party.

What a player signed in from Nanoterra gets here: a session for the address Nanoterra named. It can show the player's name,
own looks and order looks like any signed-in player. It **never opens `/admin`**: your own ways do ("Signing in to /admin").

**Two switches in `/admin` (Game switches).** Open `/admin`, **Settings**, and look at **Game switches**. It has two switches (and the friends list's choice, see "The friends list", "Nanoterra emotes", see "Options and emotes", and "Free play", below): **Nanoterra
character** (players use their Nanoterra character) and **Nanoterra sign-in** (players can sign in with Nanoterra). A press saves at once: you push nothing and deploy nothing. They start from the words in
`game.config.json` (`"character"` and `"signin"`), and a press in `/admin` wins; the Worker reads the choice at run time and keeps it in your own database
(rows of the `meta` table: `setting:character`, `setting:signin`, `setting:friends` for the friends list, `setting:emotes` for the emotes and `setting:freePlay` for free play). The switches change only these settings, never a look, a price or an order.
**The character switch needs the sign-in switch:** a player brings a Nanoterra character only by signing in from Nanoterra. **With sign-in Off, every player plays as the island's first
character**, a player who signed in from Nanoterra before included: Off means Off (the page ignores the session's character while the switch is Off, `src/client/ui/player.ts`). The character switch's "?" says this.
Turning sign-in off changes the `signin` word of your listing file (`/nano-game.json`, kept for 60 seconds) and makes the game refuse sign-in from
Nanoterra (`/nanoterra/start`, the callback and Continue) at once, so a link made before signs nobody in. **For a game that is listed, Nanoterra's review
decides what Nanoterra shows:** the sign-in word is part of your listing file, and a change to a listed game's file waits for that review. The panel cannot
see the review, so the sign-in switch's "?" says so (the review: Nanoterra's launch page, step 6).

**Free play** (a switch of Game switches, kit 0.14.0) is On by default, and the listing file says `"freePlay": true`. Off makes it `false`: it says that a
player must pay in the game to play, and Nanoterra's listing then says "Paid". The switch only says so: your game itself must ask for the payment, and
every payment goes to a wallet that you hold the key for. Like the sign-in word, the change waits for Nanoterra's review of a listed game.

**The character.** One switch, in one file (and now in `/admin`, as above): `game.config.json` says `"character": "nanoterra"` (the default) or `"own"`. Nothing else reads it
(the listing file `nano-game.json` does not carry it). With `"nanoterra"` the player is the Nanoterra island character, drawn by the package
[`@nano133/nanoterra`](https://www.npmjs.com/package/@nano133/nanoterra) (path `/character`: the same code that Nanoterra draws with). A player who
signed in from Nanoterra plays as the character they picked there: the base (a person, a round one, a bear, a bee, a robot or a pineapple), the face, the hair, the
clothes, the size and the colours, which come with the sign-in as the player's *record* (two whole numbers on closed lists, kept in your own database, and
checked again with the lists before the game draws them). A player whose Nanoterra sent no record plays in their five colours on the person body; anyone
else has the island's first look. A look from your shop (`looks.json`) that costs something paints the shirt with its body colour (the body, for a character
that wears no top, as Nanoterra's own shirt dyes do), and any look that has a hat puts it on the head of whatever body the player has. The free look leaves
the player's character alone. The body is display only: the collider, the jump and the reach are the same for every base and size. Set `"character": "own"`
for the little penguin of `character.ts` (or for a character of your own). The Nanoterra cosmetics that the player owns come with the sign-in
(`nanoterraItems` in `/api/me`) but are not drawn: the package draws the body only (a later version adds the item art).

**Be honest about whose account it is.** The state and the confirm screen close the old hole (a link that signs a victim in as the
sender). Still show the signed-in name on the first screen (this starter does, in the account button), and before any payment make clear
whose account it is. If you write your own game's server instead of using this starter, use the same package part (`/connect/worker` for a
Worker, `/connect/node` for Node) and run its conformance suite on your routes: never write the state and its compare yourself.

**The screens' look.** The screens are the package's: the build copies its stylesheet to `/nanoterra-kit.css`, and `public/nanoterra.css`
gives them your game's colours with the package's `--n133-*` tokens (the same names as the shop's). Change only those values (and, if you
want, a picture, a logo or your font: the file says how). Check a phone upright (390x844) and on its side (844x390), a tablet and a computer.

Use the details only to sign the player in to your game (Nanoterra's Terms). Your own records of them are yours to protect; Nanoterra
cannot delete them for the player.

## The friends list

The game has a **Friends** key in the top bar, next to Looks. **Game switches** in `/admin` (**Settings**) chooses which list it opens ("Friends list";
a press saves at once, kept in the `meta` table as `setting:friends`):

| Choice | What the player gets |
|---|---|
| **Nanoterra** (the default) | their Nanoterra friends, in a small nanoterra.party window in the game. Their friends see "Playing <your game>" and where they are. The friends stay on nanoterra.party: your game gets none of them. |
| **The game's own** | a friends list of your own players, kept in your own database (the tables `friend_edges`, `friend_presence` and `friend_prefs`, migration `0007_friends.sql`). Players add each other by Nanoterra name, or by address. Nanoterra friends do not show. |
| **Off** | no key. |

**Nanoterra's window needs your game's id on Nanoterra.** Nanoterra gives it when it lists your game (the launch page, step 6). Put it in
`game.config.json` as `"nanoterraId"` (for example `"nanoterraId": "my-game"`; the template has `null`). Until it is there, the game draws no
Friends key in this mode and `/admin` shows a line that says so. Nanoterra shows the window only on a listed game's own address, so on your
computer (`npm run dev`) the window stays empty: that is expected.

The parts: the key and the panel are the package's (`mountFriends` from `@nano133/nanoterra/friends/panel`, in `src/client/main.ts`); the game's own
list is the package's handler at `/api/friends` (`src/worker/friends.ts`), which answers only while the choice is "The game's own" (404 otherwise). It
uses the game's sign-in (the player's own session, never the `/admin` login), refuses a call from another site and counts 30 calls a minute for
each player. The game tells friends where the player is in plain words ("Playing a round", "Looking at looks"); change them in `whereNow()` in
`src/client/main.ts`. A friends panel that is open pauses a round, as a sheet does.

This starter has no "Delete my data" page. If you add one, call `friendsStore(env).forget(address)` (`src/worker/friends.ts`) from it, so the
player's friends rows go too (and the sign-in's and the shop's: see [The shop and the sign-in](#the-shop-and-the-sign-in)).

## Options and emotes

**Options.** The gear key in the top bar opens the player's settings, in two tabs: **Basic** (camera speed, and on a phone or a tablet
the side of the move stick) and **Advanced** (invert look, less motion, quality, and on a computer the Jump key). A change works at once
and stays in the player's browser. The settings are in `src/client/options.ts`: ask your AI assistant to add one ("add a setting that
hides the gem arrows"); `AGENTS.md` says how. The panel is the package's (`@nano133/nanoterra/options`).

**A game controller.** The left stick moves, the right stick turns the camera, A jumps, the View button opens the emotes, and the Menu button opens
the Options, where the player can give Jump and Emotes another button. The D-pad and A work in every sheet, and B goes back. While the controller is
the last input, the keys show its buttons as small pictures (the Options key, the Emotes key, the Jump key of a phone, "Back" at the bottom of a sheet). The package reads the
controller (`@nano133/nanoterra/input`); try yours at the [pad check](https://nano133-com.github.io/kit/pad-check/).

**Emotes.** With the Nanoterra character, an **Emotes** key (above Jump on a phone) opens Nano Island's wheel: Wave, Cheer, Clap, Dance,
Bow, Shrug, Laugh, Point, Sit, Facepalm and Spin, eight at a time (Edit changes which). Tap one, or hold the key and slide onto one; B
opens it on a keyboard. The dances load only when the wheel first opens, so the game's first load stays small. In `/admin`, **Nanoterra emotes**
of Game switches turns them off (no key then). Your own animations can go on the same wheel (`AGENTS.md`, "Emotes").

## What it costs

Cloudflare serves the game's files free, with no traffic limit. You pay only for many server calls.

| Your game | Plays a month | Cost a month |
|---|---|---|
| Small | 5,000 | $0 (Workers Free) |
| Medium | 250,000 | $0 on Free; $5 (Workers Paid) is safer on a busy day |
| Large | 5,000,000 | about $6.70 (Workers Paid) |

A domain of your own is optional (a `.com` is about $10 a year). Figures: Cloudflare's price pages,
read on 2026-10-21; they can change.

## The shop and the sign-in

The Looks sheet, the pay sheet and the player's sign-in come from the package
[`@nano133/nanoterra`](https://www.npmjs.com/package/@nano133/nanoterra) (paths `/shop` and `/player-signin`, since 0.9.0): the same code that other
Nanoterra games use, kept up to date there. Your game does not hold a copy. `src/worker/player.ts` sets both up on your own database and settings, and
`src/client/main.ts` draws them. Your orders, owned looks and sign-ins stay in your own database, in the same tables as before.

**What stays yours:** `looks.json` (the shop sells what it lists, at its prices), `wrangler.jsonc` and your secrets (`RECEIVE_ADDRESS`, `TEST_MODE`,
`NODE_API_KEY`, the Turnstile keys), the passkey scheme below, and the look of the page.

**The passkey.** A player can sign in with a passkey (Face ID, Touch ID or the device PIN): no app to install. The passkey makes the player's Nano
address in the browser, and the looks they buy belong to that address. Two rules keep those looks safe:

- **A passkey belongs to one domain for good.** On your `*.workers.dev` address the sign-in offers the wallet apps only, and
  `/admin` says "Your players' passkeys turn on when your game has its own domain." Give your game its own domain before your first player; the passkey turns on there.
- **Set your domain in `src/shared/scheme.ts` once, before your first player, and never change it after.** Its three texts say `your-game.example`
  now: replace that with your domain (for example `mygame.com`), run `npm test`, and write the two new values that `test/scheme.test.ts` prints into
  that test. After your first player, a change of one character gives every passkey player another address, and they lose their looks. Your AI
  assistant knows this rule (`AGENTS.md`).

After a new passkey the sign-in offers **"Keep a spare key"**: the seed of that address, to keep somewhere safe. If the passkey is lost, the
player imports the seed in a Nano wallet (for example Nautilus) and signs in with that wallet: the same address, the same looks.

If you add a "Delete my data" page, call the sign-in's `forget(address)`, the shop's `store.forget(address, now)` (it asks you to wait while an order
of the player may still be paid) and the friends list's `forget(address)` from it.

## How a sale works

1. A player signs in: a passkey, or Berry Wallet or Nautilus, signs a short message (no password, no
   payment).
2. The player picks a look. The game turns its US dollar price into XNO with public price feeds and
   asks for a **clean amount** with at most 4 decimals (for example `0.2778 XNO`). While another order
   waits with that amount, the next order asks 0.0001 XNO more, so every waiting order has its own
   amount.
3. The player pays from any Nano wallet (a QR code or a `nano:` link).
4. The game reads the Nano ledger (a node with your key first, public nodes as backup) and finds a
   payment of exactly that amount to your address, sent after the order. The look is given once.
5. A payment that comes after the order ended (15 minutes) is shown as **Paid late** in `/admin`.
   The look is not given. Send it back by hand from your wallet: the game has no key to do it.

## Paid rounds

Since kit 0.15.0 the game can sell a **paid round**: a round that a player buys and uses once. **Paid rounds are off until you add one.**
The starter's `plays.json` is an empty list (`[]`): no Play key shows, there is no "I am 18 or older" step, and the listing file says
`"paidRounds": false`. The free **Play** key stays as it is.

A paid round buys one turn of the game and nothing else. It never wins money or a prize worth money, nothing in it is random, and nothing a
player buys makes the game easier to win. Some places have laws about paid games: ask a lawyer before you turn test mode off.

**Your AI assistant can do this for you with the kit's skill `add-paid-rounds`.** To add one by hand:

1. Put a play in `plays.json`, for example an "Extra round" for 5¢:

   ```json
   [
     { "id": "extra-round", "name": "Extra round", "priceUsd": 0.05, "use": "round" }
   ]
   ```

   `use` is `"round"`, `"level"`, `"life"` or `"continue"`. `useWithinDays` is optional (1 to 365, default 30). A play has no other field
   and never the id of a look. Run `npm test`: the Worker checks the file (`checkPlays`) and stops at its start if it has a mistake.
2. Keep `TEST_MODE` on. The page now shows "Play for 5¢" beside **Play** and **Play again**. A press buys one round; a round paid in
   another tab shows "1 round ready", and a press starts it. The round uses its credit only when it starts (`/api/plays/use`, a new round
   id each time). A paid round never pauses. The key sells the first play in the file.
3. Open `/admin`, **Settings**, **Paid rounds**: "18+ only" (on: the player says "I am 18 or older" once), "Sell
   lives and continues" (off), the refund rule (14 days) and your one confirmation, "You are responsible for the laws where you
   sell". Outside test mode no paid round is sold until you confirm.
4. Turn test mode off only after your lawyer says yes.

- **Money back is by hand.** The **Sales** tab of `/admin` lists what to send back from your wallet: **Send back** has a late payment, a round not
  used in time and a round of a play you took out of `plays.json`, and "Payment with no sale" has a payment to your address that no order
  recorded. The game has no key to send it: send it from your wallet, then press **I sent it** (the payment moves to "Sent back", with Undo).
- **A price under about 5¢ can be busy.** An order nobody pays holds its amount 75 minutes, and at 1¢ (at $1 a XNO) a price has only 11
  amounts.
- `migrations/0010_plays.sql` adds the tables (`credits`, `play_adults`) and three columns of `orders`. The starter keeps it with no play
  too: it does nothing until you sell one, and the admin reads its tables.

## Run it on your computer

```sh
npm install
cp .dev.vars.example .dev.vars    # optional: your local settings and secrets
npm run dev                       # http://localhost:8787
npm run check                     # types, tests and build
```

You need Node 22.19 or newer.

The tests use a fake Nano node and keys made in the test: no network and no money. Sign in from Nanoterra stays off on your computer
(no `NANOTERRA_SECRET` in `.dev.vars`): see "Sign in from Nanoterra".

## Moving to new tool versions

A game made from an older copy of this starter does not get new tool versions by itself. Vite 8.3.0 to 8.3.6 has a
critical fault in its development server ([GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)). In your game's folder, run this line, then
`npm run check`, then deploy:

```sh
npm install -D --save-exact vite@8.3.8 wrangler@4.177.0 miniflare@5.20261217.1 @cloudflare/workers-types@5.20261217.1
```

Wrangler 4.177.0 needs Node 22.19 or newer.

## Moving to a new kit version

Move the kit with `npm install @nano133/nanoterra@<version>`, then run `npm run check`. Read the kit's CHANGELOG for each version you skip.

- **0.14.0 (free play):** the store contract in `test/adminConformance.test.ts` fails ("the rows of the game changed after saving the settings")
  until its `snapshot()` leaves out the new setting row too: add `'setting:freePlay'` to its list `NOT IN ('setting:character', ...)`. Then
  read the setting in `settingsOf` (`src/worker/admin.ts`) and write `freePlay: freePlayOn(settings)` in `listing()` (`src/worker/index.ts`).
  No migration: the setting is a row of `meta`.
- **0.15.0 (paid rounds):** add `migrations/0010_plays.sql` (the kit's `@nano133/nanoterra/shop/d1-plays.sql`) and its name in `MIGRATIONS`
  (`test/helpers.ts`), and apply it BEFORE you deploy. The store contract's `snapshot()` leaves out five more setting rows:
  `'setting:adultsOnly'`, `'setting:sellLives'`, `'setting:refundDays'`, `'setting:refundWords'` and `'setting:lawsConfirmedAt'`. A test
  that builds the admin's game state by hand adds `legal: DEFAULT_LEGAL`. The admin's press may be 2048 bytes (was 512). The listing file
  gets `paidRounds: paidRoundsOn(plays)`. A game that sells no paid round still needs the migration file, because the starter's admin
  store reads the plays' tables (`createD1Store(env.DB, { plays: true })`).
- **0.16.0 (the new pay sheet):** no code change. Buy in the kit's list of looks (the starter's Looks keys open it) first shows the look large
  with its price (the offer step; `offer: false` in `mountShop` keeps the 0.15 flow), and a paid sheet stays on its success until "Keep
  playing". A test of your own that pins the shop's words or its class names can fail now: delete it (`AGENTS.md`, "Tests"). Optional:
  `preview`, `next` and `celebrate` in `mountShop`, and the new `--n133-*` tokens in `style.css` (the kit's README, "The pay sheet").
- **0.17.0 (Sign in from Nanoterra in the kit):** the starter's own `src/worker/nanoterra.ts` became the kit's part (`@nano133/nanoterra/connect`;
  the kit's README, "Moving the game starter onto the part"). A copy of the game made before this change can follow the same steps. Check your
  live `NANOTERRA_SECRET` first: the kit refuses a secret that is not the one Launch showed (`ns_` and 43 characters) with "set up wrong".
  A test secret is `connectTestSecret()` from `@nano133/nanoterra/connect/conformance`. A "Sign in as <name>?" screen that is open at the
  deploy fails once ("That sign-in has run out"): the player presses Play again.
- **0.18.0 (the try-on stage):** no change. The kit's CHANGELOG has the two lines that turn it on.
- **0.19.0 (maintenance):** the store contract's `snapshot()` leaves out three more setting rows. Take every row from the kit, so that the next
  one needs no change: `import { SETTING_KEYS } from "@nano133/nanoterra/admin"`, and `NOT IN (...)` of `Object.values(SETTING_KEYS)` and
  `'salt'`. The Maintenance card in `/admin` is optional (the kit's README, "Maintenance"); this starter does not turn it on.
- **0.20.0 (Nanoterra's own site):** Nanoterra moved from nano133.com to [nanoterra.party](https://nanoterra.party). Change `NANOTERRA_ORIGIN` in
  `src/shared/security.ts` to `"https://nanoterra.party"` (without it the friends window stays empty) and the two addresses in
  `test/nanoterra.test.ts`, then deploy. Your client id, your secret and your players' addresses stay the same. **An older kit stops signing
  players in from Nanoterra** when nano133.com stops answering for it: they then play as guests.
- **0.21.0 (the admin in Nanoterra's look):** `/admin` has a header and five tabs (Home, Looks, Sales, Players, Settings) and ten themes
  (Settings > Theme). Three changes: pass `header: { name: CONFIG.name }` to `mountAdmin` (`src/client/admin.ts`: the panel draws the game's name
  and "Back to the game"), take `<header class="admin-head">` out of `admin.html`, and take the `.admin` box, the `.admin-head` rules and the page's
  colours out of `src/client/admin.css` (keep only the rules that let the page scroll). The admin page no longer needs
  `@nano133/nanoterra/admin-signin/style.css`: the panel's sheet styles the sign-in. Sales has "I sent it" for a payment you sent back (the new route
  `POST /api/admin/sendback`); no migration, a mark is a row of `meta`. The panel reads the codes of your warning lines (`adminStatus` in
  `src/worker/admin.ts`): the late payments and the rounds to send back show in Sales, not as notes, so keep the lines as they are.
- **0.23.0 (a hidden tab is silent):** a game with sound gives its audio context and its audio elements to `quietWhenHidden`
  (`@nano133/nanoterra/input`), and takes its own `visibilitychange` handler for the sound away. Follow `src/client/sound.ts` (the list) and
  `src/client/main.ts`, "leaving the page" (the call, `quiet.hold()` at the Paused card and `quiet.letGo()` at Resume). A game with no sound
  changes nothing.
- **0.24.0 (where a passkey lives):** install `@nano133/signin@^0.5.2` with it. No code change. The sign-in sheet's Passkey step says "Keep the
  passkey in your phone, browser or password manager." A new passkey with no copy (a security key, one that stays on one PC) cannot skip "Keep a
  spare key": it is lost with its device, and the player's looks with it. A game that gives the sheet its own `words` may add `spareAlone`.
- **0.24.1 (no bar at the left):** no code change. The sign-in sheet's fault line and "This passkey has no copy." (`.n133s-fault`), and the guard
  line of "Sign in as <name>?" (`.nt-guard`), are tiles with a thin edge all round, not tiles with a bar at the left. A game whose own stylesheet
  dresses one of the two looks at it once.
- **0.27.0 (two more ways into your admin page):** "Continue with Nanoterra" and the owner's passkey on a `*.workers.dev` address. Follow the starter:
  the `nanoterra` line of `adminSigninOf` (`src/worker/admin.ts`), `nanoterraAdmin` in `/api/config` and the admin's sign-in asked before
  `nanoterraConnect` (`src/worker/index.ts`), and `signIn` and `cards` with no `previewHost` (`src/client/admin.ts`). No migration. A game that wants
  neither changes nothing. It brings 0.26.0 too: a touch screen can show the wallet's QR code, and Back then the same wallet does not wait for ever.
- **0.28.0 (Nanoterra's Admin key signs you in):** nothing to change. With "Continue with Nanoterra" on (0.27.0 above), the Admin key beside your game
  on Nanoterra opens `/admin` with you signed in.
- **0.29.2 (a game controller):** your game decides. With no change, the package's own sheets do not move with a controller either: one call of
  `listenPad` starts it. Follow the starter: `src/client/game/controls.ts` (the sticks and Jump), `padBinding` in `src/client/options.ts`, and in
  `src/client/main.ts` "a controller", `game.controls.onPad` and each `sheetOpened` (the start card, the Paused card, the end card; the account sheet's
  is in `src/client/ui/sheet.ts`). It brings 0.29.1 too: Up and Down in a sheet go to the next row first.

- **0.41.0 (Connect my game):** one press on Launch my game gives your game its client id and secret. To take it in an
  older copy: in `src/worker/index.ts` call `withNanoterraPair(env)` for `/nanoterra/`, `/api/admin*` and `/api/config`,
  and add `nanoterraConnectGame` (`src/worker/nanoterra.ts`) under `/nanoterra/`. A secret set by hand works as before.

## Files you will change

| File | What |
|---|---|
| `game.config.json` | The game's name, its one line, your name, the round's length, the character switch (`"character": "nanoterra"` or `"own"`), and your game's id on Nanoterra (`"nanoterraId"`, `null` until Nanoterra lists your game; the friends list needs it, see "The friends list") |
| `looks.json` | The looks, their prices in US dollars and what they change |
| `plays.json` | The paid rounds and their prices in US dollars (see "Paid rounds"). The starter's is `[]`: no paid round |
| `public/looks/` | The looks' own 3D models (`.glb`), named in a look's `slots` |
| `src/client/game/` | The 3D game: the island (`world.ts`), the character, the gems, the rules (`game.ts`) |
| `src/client/options.ts` | The player's settings (the Options key) |
| `src/client/sound.ts` | The list of your game's sounds (empty in the starter): what is in it stops in a hidden tab |
| `src/shared/scheme.ts` | Your domain in the passkey scheme: ONCE, before your first player (see "The shop and the sign-in") |
| `public/art/` | The listing pictures (`wide.jpg` 1600×900, `tall.jpg` 900×1600). `npm run pictures` makes them from your game (`scripts/pictures.mjs`) |

Do not change the payment check, the reservation, the admin guard or the sign-in. The shop, the player's sign-in, the admin's sign-in and Sign in from
Nanoterra come from the package `@nano133/nanoterra`: do not copy their code into your game. `AGENTS.md` says why.

MIT license. Copyright Pugs, LLC. Made by [nano133.com](https://nano133.com). The shop, the two sign-ins (the player's and the admin's) and Sign in
from Nanoterra are [`@nano133/nanoterra`](https://www.npmjs.com/package/@nano133/nanoterra); Sign in with Nano is
[`@nano133/signin`](https://www.npmjs.com/package/@nano133/signin).
