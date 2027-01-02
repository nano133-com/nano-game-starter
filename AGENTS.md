# AGENTS.md

Notes for an AI coding assistant (Claude Code, Codex, Cursor, Gemini and others) that helps a creator
change this game. The creator may not be a programmer: explain each change in plain words, and ask
before anything that touches money, sign-in or secrets.

## What this is

A small 3D game (Three.js, built with Vite) and a Cloudflare Worker (TypeScript) with a D1 database. The
game sells **looks** (cosmetics) for Nano (XNO). The money goes straight from the player's wallet to the
creator's address. The Worker holds **no key**: it only reads the Nano ledger to see that a payment came.

| Path | What |
|---|---|
| `game.config.json` | Name, one line, creator name, listing pictures, round length, the defaults of the two switches (`"character"`, `"signin"`), and `"nanoterraId"` (the game's listing id on Nanoterra, or `null`; checked in `src/shared/config.ts`). Safe to change. |
| `src/worker/admin.ts`, `src/client/admin.ts` | The admin (`/admin`) **is the package** `@nano133/nanoterra` (paths `/admin`, `/admin/d1`, `/admin/panel`, `/admin/style.css`): the guard, the routes, the D1 store, the panel (Home, Looks, Sales, Players and Settings) with Game switches in Settings (two switches, the friends list's choice and "Nanoterra emotes", kept in the `meta` table as `setting:character`, `setting:signin`, `setting:friends` and `setting:emotes`), the Looks tab, the sales. The admin's wallet sign-in **is the package's too** (`@nano133/nanoterra/admin-signin`, `/admin-signin/d1`, `/admin-signin/panel`; the panel's `/admin/style.css` styles it; see "The admin's sign-in" below). These two files only give the package what is this game's own: the owner, the status, the looks, the limits and the person check. See "Rules for looks" (the Looks tab never writes) and the admin guard below. |
| `looks.json` | The looks: `id`, `name`, `priceUsd`, and `change` (`body` colour, optional `hat` and `hatColor`), and optional `slots` (a model in `head`, `hand` or `back`). Safe to change, with the rules below. |
| `public/looks/` | The looks' models (`.glb`). Each passes `test/lookModels.test.ts`. |
| `src/client/game/` | The game: `world.ts` (the level), `character.ts` (what a character does, and the penguin), `nanoterraCharacter.ts` (the Nanoterra character), `hat.ts`, `gems.ts`, `controls.ts` (keys and thumbs; they let go when the page is left: `releaseWhenLost` from `@nano133/nanoterra/input`), `game.ts` (rules, speed, camera). `main.ts` pauses a free round when the player leaves the page (`pauseWhenLeft`, same path) and keeps it paused until Resume; a round that costs money must not stop its clock. Safe to change. |
| `src/client/sound.ts` | The game's sounds: one list, empty in the starter. `main.ts` hands it to `quietWhenHidden` (same path), so a hidden tab is silent and the sound waits behind the Paused card. A game that adds sound puts its audio context and each audio element that plays in the list. Never add a `visibilitychange` handler for a sound. |
| `src/client/options.ts` | The player's settings (`@nano133/nanoterra/options`): one store, kept in this browser (`n133-options:gem-island`), with the Options key and panel mounted in `main.ts`. See "The options menu" below. |
| `src/client/ui/`, `src/client/style.css` | The account sheet and the look of the page. The Looks sheet, the pay sheet, the player's sign-in sheet and the admin's sign-in **are the package's** (see "The shop and the player's sign-in" and "The admin's sign-in"); `style.css` only gives them the game's colours. Change with care (see "Never change"). |
| `public/` | Static files: `art/wide.jpg`, `art/tall.jpg`, `favicon.svg`, `nanoterra.css` (the game's colours for the Sign in from Nanoterra screens: see "Safe changes"), and `boot.js` (what the start card says when the game's files do not come: see "Slow networks"). |
| `scripts/` | `compress-models.mjs` (`npm run compress:models`): see "Slow networks". `pictures.mjs` (`npm run pictures`, with `npm run dev` running): makes the two listing pictures in `public/art/` from the game with the computer's own Chrome or Edge. Change its `POSE` when a picture misses the game. |
| `src/worker/` | The server. See "Never change". The shop and the player's sign-in are the package's: `src/worker/player.ts` only sets them up on this game's tables and settings. The admin's sign-in is the package's too: `src/worker/admin.ts` sets it up. |
| `src/shared/scheme.ts` | The FROZEN passkey scheme of this game (see "The shop and the player's sign-in"). Set your domain in it once, before the first player; never change it after. |
| `src/shared/` | Code for both sides: looks (`looks.ts`, with the rules in `@nano133/nanoterra/looks`), config, the passkey scheme, security headers. |
| `src/worker/nanoterra.ts` | Sign in from Nanoterra: the package's part (`@nano133/nanoterra/connect/worker`, the four routes under `/nanoterra/`). The file gives it only what is this game's own: its session, the session here for a press, the `nanoterra_players` row, the switch of `/admin` and "Connect my game". See "Never change", 9. |
| `src/worker/friends.ts` | The game's own friends list (the admin's friends setting `"own"`): the package's handler (`@nano133/nanoterra/friends`) at `/api/friends` on the D1 tables of `migrations/0007_friends.sql`, with this game's directory of players (a Nanoterra username or a short address; never a full address to the browser). See "The friends list" below. |
| `migrations/` | The database tables. Add a new numbered file; never edit an applied one. |
| `test/` | Tests for the policy's frames (`headers.test.ts`), money, records and sign-in. |

## How to work

```sh
npm install
npm run dev        # build, apply the local database, run on http://localhost:8787
npm run check      # typecheck + tests + build: run it before a push (see "Tests")
```

- Local secrets go in `.dev.vars` (copy `.dev.vars.example`). Git ignores it. Sign in from Nanoterra stays off on your computer (no
  `NANOTERRA_SECRET` there): it works on the deployed game.
- A push to the creator's GitHub repository deploys the game (Cloudflare Workers Builds runs
  `npm run build`, then `npm run deploy`, which applies new database migrations first).
- To deploy by hand: `npx wrangler login`, then `npm run deploy`.
- Test the game on a phone first (portrait and landscape), then a tablet, then a computer.

## Tests

Write a test only when a fault can **lose money, lose a player's progress, or open an account**. A look, a layout, words, a sound
or a new feature gets no test: play the game and look. Before a push, run `npm run check`, then play the part you changed once.
Add no gate and no browser test script (one short play script at most). When a change breaks a test that is not about money,
progress or an account, delete that test: do not repair it. After a change to money, sign-in or saved data, ask one fresh reviewer
(a person, or a new assistant session) to read the diff. **Never delete or weaken these (in `test/`) to make a change pass:**

- **Money:** `paid-round`, `admin` (test mode, the rounds to send back).
- **Money and saved data:** all of `purchases.test.ts` (a payment is found after the buyer closed the page; a new migration keeps every
  purchase).
- **Sign-in and `/admin`:** `admin`, `adminConformance`, `adminLogin`, `adminNanoterra`, `adminPasskeys`, `adminSignin`, `signin`,
  `wallets`, `connectConformance`, `connectSetup`, `nanoterra`, `gameSwitches`, `http` (the cookies), `headers` (no site frames the game).
- **Wallet keys and saved data:** `scheme` (a passkey's Nano address never changes), `adminConformance` and `gameSwitches` (a setting
  changes no order or owned look), `friends` (the game's own friends list).

Some of these cases expect the starter's own values: the look `sunset`, named Sunset, at $0.25 (`admin`), and an empty
`plays.json` (`admin`, `gameSwitches`). When you change `looks.json` or `plays.json` on purpose, change those expected
values to match. That is not weakening: keep every case. Two cases in `gameSwitches` check words only ("each switch says
in words what it does" and "the character switch says that it needs sign-in"): delete one when a change breaks it.

Keep `"signin": "exchange"` in `game.config.json`: the sign-in tests read that file. To turn sign-in from Nanoterra off,
use the switch in `/admin`.

## Safe changes

- **The level:** add or move trees and rocks in `world.ts` (each one also needs a collider), change
  colours, the sky, the island's size (`ISLAND_RADIUS`).
- **The rules:** speed, jump, gravity and camera in `game.ts`; the round's length and the number of
  gems in `game.config.json`; how gems score in `gems.ts`.
- **The character:** `game.config.json` `character` is the ONE switch: `"nanoterra"` (the default: `nanoterraCharacter.ts`, the package
  `@nano133/nanoterra`, path `/character`, as the character the player picked in Nanoterra: the record that `/api/me` gives) or `"own"` (the penguin in
  `character.ts`). Do not read it anywhere else, and do not put it in `nano-game.json` (the listing does not carry it). Both do what `Avatar` in
  `character.ts` says, so `game.ts` does not know which it has. The hats are in `hat.ts` and both wear them (on a Nanoterra body each base has its own head: the kit's
  `BASE_SPECS[base].hat` says where a hat sits): a new hat needs its name in `HATS` (`src/shared/looks.ts`) and a `case` in `buildHat`. A shop look that costs
  something paints the Nanoterra character's shirt (its body when it wears no top); the free look must never hide the character that a signed-in player brought.
  The body is display only: never give a base or a size a different collider, jump or reach.
- **Looks:** add a look to `looks.json` with a new `id`. Keep one free look (`priceUsd: 0`).
- **The sign-in pages' look:** the screens of Sign in from Nanoterra ("Sign in as <name>?", "Switch to <name>?" and the error pages) are the
  package's HTML and stylesheet (`@nano133/nanoterra/connect/style.css`, which the build copies to `/nanoterra-kit.css`: never copy it into the
  repository). `public/nanoterra.css` gives them the game's look with the package's tokens (`--n133-ink`, `--n133-paper`, `--n133-gem` and the
  rest, with their `--n133-dark-*` twins): change those values. Optional: a picture behind the card (`--nt-picture`, `--nt-picture-tall`,
  `--nt-dim`, a file in `public/art/`), a logo (the "Optional: your logo" rule: a CSS background, so the page has no `<img>`) and your own font
  (the file in `public/fonts/` WITH its licence, the `@font-face` at the top). The pages' policy is the package's (`CONNECT_CSP`): only the
  game's own files, no inline style. Never hide a part of a screen or change its words, forms or order. Keys stay 48 px or taller. Check a phone
  upright (390x844) and on its side (844x390), a tablet and a computer: no sideways scroll, the card and its keys on screen.
- **A look's model:** a look's slot `head`, `hand` or `back` names a model in `public/looks/` (`"slots": { "hand": "shovel" }` is
  `public/looks/shovel.glb`). `src/client/game/worn.ts` loads it (GLTFLoader, only when worn), shares it and frees it; the Nanoterra character
  hangs it on `socket(slot)` and the penguin on its own flipper, head or back. A hand model has an empty `grip_R` node where the hand holds it.
  `test/lookModels.test.ts` runs the package's cosmetic check (`@nano133/nanoterra/model`, `COSMETIC_LIMITS[slot]`) on every model there: keep
  a new model inside those limits, for the phones. It is a test of a look (see "Tests"). In a run, `hold` in `worn.ts` turns a hand model down (the elbow's bend would lift it in front of the
  face); a back model gets the package's `hideTail` and `hideWings`.
- Keep the first load small (see "Slow networks"), and keep 60 frames a second on a mid-range phone: few objects, simple
  materials, no real-time shadows.

## Slow networks

Many players are on a phone with a weak signal. On 3G the game must show its start card at once, say what it is doing, and
never leave a white screen or a loader that does not end. Six rules:

1. **The start card comes before the script.** `index.html` paints the card with the Play key as "Loading…" (disabled); `main.ts`
   makes it "Play" when the game can start (`data-boot="ready"` on `<html>`). Keep the card in `index.html`, and never make the
   start wait for the network: `/api/config` and `/api/me` answer later.
2. **Every wait ends, and says the right thing.** `style.css` shows "Still loading. Your connection is slow." after `--boot-slow`
   (8 s) and, in place of Play, "This is taking too long. Check your connection, then try again." with a "Try again" link after
   `--boot-stall` (30 s): no script needed. `public/boot.js` runs right after the game's script (index.html loads it after; the
   Content Security Policy allows no inline script). When the game's script did not run, it asks the server for the page again:
   another game script there means a deploy ("A new version of the game is out.", key "Reload"); no answer, or the same script,
   means the network ("The game did not load. Check your connection, then try again.", key "Try again"). Never tell a player
   about a new version when it was the network. A part that loads later with `import()` and fails shows "Part of the game did
   not load. Check your connection." and the game goes on. A loader of your own needs the same: a time limit and a Try again.
3. **Load later what is used later** (`import()` or `fetch` at the moment of use): a look's model (`worn.ts`), the emotes, a level
   the player has not reached. **Sounds load after the first tap, never before Play** (a browser plays no sound before a tap
   anyway). The starter has no sound; a game that adds music starts its download from the Play key's press, and puts what plays it in the
   list of `src/client/sound.ts` (a hidden tab is silent).
4. **Small models.** After you add or change a `.glb` in `public/`, run `npm run compress:models`, then `npm test`. Cloudflare
   does not compress `.glb` files, so their size on disk is what the phone downloads. The script stores normals and colours in
   fewer bytes (KHR_mesh_quantization; three.js reads it with no decoder) and keeps positions and names as they are, so the kit's
   cosmetic check still reads the model (the shovel: 48 KB to 29 KB). Do not use meshopt or Draco compression: their decoders
   need WebAssembly, which the Content Security Policy does not allow (see "Never change", 7), and the kit's check refuses them.
5. **Keep the first download under the budget:** 300 KB before Play on a phone (the starter is about 220 KB). A big library,
   picture or model goes in a chunk that loads later (`import()`), never in the imports of `main.ts`.
6. **Try it on a slow line.** After you add a file, a library or a loader, open the game once with the network set to Slow 4G
   or 3G and the cache off (the browser's developer tools), at a phone's size. On Slow 4G aim for the start card within 2 s and
   Play within 4 s; on 3G, 3 s and 8 s. The Network tab also shows the bytes before Play. To see "The game did not load", block
   the game's script there.

## Rules for looks

- A look only changes how the character looks. **It never changes a score, a speed or a rule.**
- Every look shows its price before the player buys. **Nothing random: no loot boxes, no mystery
  items, no chances.**
- **Never change or remove the `id` of a look that someone may own.** Owned looks are stored by id.
  To retire a look, keep it in the file.
- Prices are in US dollars with at most 4 decimals: there is no minimum, so a fraction of a cent works (`0.005` is half a
  cent). The server reads them from `looks.json`; the browser never decides a price.
- The rules of the file are in the package `@nano133/nanoterra`, path `/looks` (`checkLooks`, `lookProblems`, `removalProblems`, `looksJson`). Use them; do not
  copy them. (The old check refused $0.07, $0.29 and $1.10: `priceStepOk` and `wholeCents` compare a price with its own decimal text.)
- **The Looks tab (`/admin`) never writes.** It edits a draft in the creator's browser and gives text to copy. Do not add a server call that
  changes `looks.json`, the database's looks or prices: an editor would give the server a new way to change data. A change of looks is a
  change of the repository, pushed to GitHub. **Game switches (Settings) are not the Looks tab:** their two switches, the friends list, the emotes and free play (`POST /api/admin/game`) write only the five
  settings `setting:character`, `setting:signin`, `setting:friends`, `setting:emotes` and `setting:freePlay`, behind the same admin guard; the route takes nothing else, and the package's store contract (run in
  `test/adminConformance.test.ts`) proves that saving changes no other `meta` row, order or owned look. Keep it that way: never add a looks, price, order or address field to it.
  The test's `snapshot()` leaves out every setting row of the kit (`SETTING_KEYS` of `@nano133/nanoterra/admin`, thirteen since 0.19.0), so a kit version that adds one needs no change here.
- `GITHUB_REPO` (a setting, `owner/name`) only gives the Looks tab's Draft bar its link to `looks.json` ("Open on GitHub"). It is not a secret and it gives the game no GitHub access.

## The friends list

- The admin's **Game switches** (Settings) have a third choice, the friends list: `"nanoterra"` (the default), `"own"` or `"off"` (`setting:friends` in `meta`). The Worker reads
  it in ONE place, `settingsOf` in `src/worker/admin.ts`, and gives it in `GET /api/config` as `friends`, with `nanoterraId` from `game.config.json`. Do not read it
  anywhere else.
- `src/client/main.ts` mounts the key once, after `/api/config` (`mountFriends`, `@nano133/nanoterra/friends/panel`, and its `style.css`), in `#friends` in the HUD's
  right group. **Never hide it with `display: none` and never remove it:** in the `"nanoterra"` mode its window holds the player's live connection. With `"nanoterra"`
  and no `nanoterraId` there is no key, and `/admin` says why. `whereNow()` gives the plain text that friends see; keep it short and true.
- `/api/friends` answers only in the `"own"` mode (404 in the others). Its player is the PLAYER session (`signin.session()`, cookie `session`), **never the admin cookie**. The
  package's handler checks the origin (a POST from the game's own page) and the limit (30 calls a minute for each player). `test/friends.test.ts` runs the package's
  `friendsStoreConformance` on the real D1 tables, and pins the refusals.
- The window's frame comes from `https://nanoterra.party` (`frame-src` in `src/shared/security.ts`). Do not add another origin for it.
- There is no "Delete my data" yet. A page that adds one calls `friendsStore(env).forget(address)` too (and the shop's and the sign-in's, see below).

## The options menu

- `src/client/options.ts` makes ONE store (`createOptions`, `@nano133/nanoterra/options`) with only the settings the game honours: Camera speed, Move stick (a phone
  and a tablet), Invert look, Less motion, Quality, and the Jump key (a desktop). The browser keeps only what differs from the device's default, under
  `n133-options:gem-island`. `main.ts` mounts the gear key in `#options` (the HUD's right group) with `mountOptions`, and holds the round still while the panel is open,
  as it does for the sheets and the friends panel (`holdGame`).
- Where each one works: `controls.ts` reads Camera speed (50 is the game's own speed: `TOUCH_LOOK` and `MOUSE_LOOK` times value / 50), Invert look, Move stick (the
  stick's half of the screen; `style.css` moves Jump and Emotes to the other side) and the Jump key (`keys.jump`, a `KeyboardEvent.code`); `game.ts` sets the
  pixel ratio from Quality (low 1, medium 1.5, high 1.75 on a touch screen and 2 elsewhere) and gives Less motion to the character; `style.css` calms the HUD with
  `html[data-n133-opt-reduced-motion="true"]` (`reflectOptions`). Each value is read when it is used, or followed with `options.subscribe`, so a change works at once.
- **To add a setting:** add its def to `defs` in `options.ts` (a kit setting by name with `common("...")`, or your own: `{ kind: "toggle", key: "hints", label:
  "Show hints", tab: "basic", group: "Game", default: true }`; kinds `"toggle"`, `"choice"`, `"range"` and `"key"`), read it with `options.get("hints")` where the game
  uses it, and follow a change with `options.subscribe`. Offer only what the game really does (the starter has no sound, so it offers no volume). Never keep a second
  copy of a setting in your own storage, and never use a setting for a rule, a score or a price. The kit's README ("The options menu") has every field.

## A game controller

- `game/controls.ts` calls the kit's `listenPad` (`@nano133/nanoterra/input`): the left stick moves, the right stick turns the camera (`PAD_LOOK`, times Camera
  speed), and the button in `pad.jump` jumps. Every other button goes to `onPad` (`main.ts`): Start opens Options, the button in `pad.emotes` opens the wheel. The
  two bindings are `padBinding` defs beside their keys, so Options shows and changes them. Never read `navigator.getGamepads()` yourself.
- **A screen over the game is a sheet.** The kit's sheets move with the controller by themselves. Each screen of the game's own calls `sheetOpened({ root, back })`
  after it shows, and the function it gets back when it goes: the start card, the Paused card and the end card (`main.ts`) and the account sheet (`ui/sheet.ts`). While
  one is open the game hears no button. A screen you add over the game does the same, or a controller cannot use it and the game still hears the buttons behind it.
- The end card takes no press for its first 0.7 s: a player who still presses Jump as the time ends must see the score first.

## Emotes

- Nanoterra's eleven emotes (Wave, Cheer, Clap, Dance, Bow, Shrug, Laugh, Point, Sit, Facepalm, Spin) on the kit's wheel (`@nano133/nanoterra/emotes`), for the
  Nanoterra character only: the penguin has none. `main.ts` mounts the Emotes key in `#emotes` (above Jump on a touch screen) once `/api/config` has answered, and
  only then adds the wheel's own settings to the options ("Show the Emotes key" and the wheel's key, B; a multiplayer game adds all of `EMOTE_OPTIONS`, with "Show
  other players' emotes"). The round
  holds still while the wheel is open. `nanoterraCharacter.ts` plays a pick (`createEmotes(body).play(id)`); the character's `update` plays it over the walk, and a
  move or a jump ends a whole-body one (Dance, Sit).
- **The clips load only when the wheel first opens** (`loadEmotes`, a chunk of its own, `clips-<hash>.js`, and the pictures `icons-<hash>.webp`). Never import the
  clips yourself: they must stay out of the first load.
- **The admin's switch:** "Nanoterra emotes" in Game switches (`emotes`, `"on"` by default, or `"off"`) is read in ONE place, `settingsOf`, and given in
  `GET /api/config` as `emotes`. Off: no key and no wheel (a game with its own emotes keeps those on the wheel; see below).
- **A game's own emotes:** give the wheel the list, Nanoterra's ids and your own: `mountEmotes(el, { ..., emotes: ["wave", "dance", { id: "flip", label: "Flip",
  icon: "/art/flip.png" }], onPlay: (id) => (id === "flip" ? myFlip() : game.emote(id)) })`. An emote is display only: never a score, a rule or a price.
- **Multiplayer** (the starter is single-player): send each emote from `createEmotes(body, { onEmote: (e) => send(emoteMessage(e)) })` and play the others' with
  `playRemote(theirBody, { id: readEmoteMessage(message) }, { options })`, and add `EMOTE_OPTIONS` to the store; with `emotes` `"off"`, send none and play none. The kit's README ("Emotes") has the rest.

## The shop and the player's sign-in

Both come from the package `@nano133/nanoterra` (since 0.9.0). The game does not keep a copy of either: do not copy their code back into this repository.

- **The shop** (`@nano133/nanoterra/shop`): the order routes (`POST /api/orders`, `GET /api/orders/{id}`, `POST /api/orders/{id}/check`), the unique clean
  amount of each order, the match on the ledger, the price, the nodes and the payment scan. `src/worker/player.ts` makes it with `createShop(env, { catalogue:
  looks.json, player })` from `/shop/worker`; the cron (`*/10`, `scheduled` in `src/worker/index.ts`) and the admin's "Check payments" (Sales) call `shop.scan()`.
  The page mounts `mountShop` (`/shop/panel`, with `key: false`: the game's own Looks keys call `shop.open()`) and its stylesheet. Its pay sheet
  (kit 0.16.0): Buy first shows the look and its price (the offer step), and a paid sheet stays on its success until "Keep playing". The tables are the game's own
  (`orders`, `owned`, `meta`, `hits`, from `migrations/0001_init.sql`): the package reads and writes them as they are.
- **Paid rounds** (kit 0.15.0, `plays.json`; the kit's skill `add-paid-rounds` and its SPEC step 15) are OPT-IN: the starter ships `plays.json` as `[]`, so no
  Play key, no 18+ step and `"paidRounds": false`. Add a play only when the owner asks for one. The wiring stays in place: the shop gets `plays` and `legal` (`loadLegal` of the
  admin store, `createD1Store(env.DB, { plays: true })`), the admin handler `plays` and `unmatched`, `mountAdmin` `plays`, and the page `mountShop` with
  `plays` and `onCredit` and two `shop.playKey`s. `startPaidRound` (`src/client/main.ts`) makes a NEW round id, posts `/api/plays/use`, and starts the
  round only after `{ used: true }`; a paid round never pauses. The tables are `migrations/0010_plays.sql` (the kit's `shop/d1-plays.sql`). A paid round
  buys one turn and nothing else: never a prize, a ticket, money, anything random or a better chance to win. Never change the defaults of Paid rounds (Settings), never
  press the owner's confirmation, never turn test mode off by yourself (`ai/SELL.md` does it, after the creator's clear yes), and never add a key or a send for money back (the admin lists it; the owner sends it by hand).
  A pretend payment exists only in tests (`test/paid-round.test.ts`).
- **The player's sign-in** (`@nano133/nanoterra/player-signin`): a passkey, or Berry Wallet or Nautilus, on `/api/signin/*` and `/api/signout`, with
  the session cookie `session`. `src/worker/player.ts` makes it with `createPlayerSignin({ store: createD1PlayerSignin(env.DB), ... })`. The ADMIN signs in on a
  route of its own (`/api/admin-signin`, see "The admin's sign-in"): a call on the player's paths with `scope: "admin"` (the old admin call) is refused. Everything
  that needs the player reads `signin.player(request)` or `signin.session(request)` (the shop, `/api/me`, the friends list); never an address from a body. A
  sign-in from Nanoterra makes its session with `signin.signIn(request, address, "nanoterra")`. The page mounts `mountPlayerSignin` (`/player-signin/panel`)
  and its stylesheet; the account key and the shop's Buy open it. `migrations/0008_player_signin.sql` is the package's `d1.sql`: it adds `signin_once` (the
  passkey's once-only keys) and keeps every table and session.
- **The passkey scheme is FROZEN** (`src/shared/scheme.ts`). A passkey player's account, and so every look they buy, lies at the address its three texts give.
  The template has `your-game.example`. **The creator sets their game's domain in the three texts ONCE, before the first player**, runs `npm test`, and writes
  the two new vectors that `test/scheme.test.ts` prints into that test. After the first player, never change a character of it, and never change the vectors
  to make the test pass: every passkey player would lose their looks. A new scheme is a new `versionByte` with new texts, never an edit.
- **No player's passkey on `*.workers.dev`.** A passkey belongs to one domain for good, and a game on the preview address moves to its own domain later. So on
  `*.workers.dev` the sign-in sheet offers the wallet apps only (the package's default; do not pass `passkey: true`), and `/admin` says "Your players' passkeys turn on when your
  game has its own domain." (`mountAdmin(..., { playerPasskeys: true })` in `src/client/admin.ts`). Set the domain before the first passkey player.
- **What the game keeps:** `looks.json` (the shop's catalogue, the page's list and the admin's Looks tab: the same file), `wrangler.jsonc` and the secrets (the shop
  reads `RECEIVE_ADDRESS`, `TEST_MODE`, `NODE_API_KEY`, `NANO_NODES`, `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET` itself), the frozen scheme, the account
  sheet and the Content Security Policy (`src/shared/security.ts` merges the shop's `SHOP_CSP` into the game's own list with `mergeCsp`).
- **"Delete my data"** (the starter has none): a page that adds one calls `playerSignin(env).forget(address)`, `shopOf(env).store.forget(address, Date.now())`
  (it answers `waitUntil` while an order of the player may still be paid: try again then) and `friendsStore(env).forget(address)`.

## The admin's sign-in

It comes from the package too (`@nano133/nanoterra/admin-signin`, since 0.11.0): the game does not keep a copy of it. Do not copy its code back into this repository.

- **The route is fixed: `/api/admin-signin`** (`POST /start` `{ way, turnstile? }`, `GET`/`POST /nano/:id` for Berry Wallet, `POST /nautilus?id=` for Nautilus,
  `POST /check` `{ id, way }`, `POST /signout`). `src/worker/admin.ts` makes it with `adminSigninOf(env, now)`: `createAdminSignin({ store:
  createD1AdminSignin(env.DB), owner: receiveAddress(env), limit, visitor, personCheck })`. `owner` is null while `RECEIVE_ADDRESS` is unset or the example
  address: then nobody makes an admin login. The Worker answers `adminSigninOf(env, now).handle(request)` first, before the player's sign-in.
- The admin handler reads the admin login with the sign-in's `session(request)` (the cookie `admin` only), and its store's "Sign out everywhere" and Sign-ins
  list are the sign-in's `signOutEverywhere()` and `recentLogins()` (`gameStore` in `src/worker/admin.ts`). The cron calls its `clean()`.
- The store is the game's own tables (`signin_requests` and `sessions` with `scope = 'admin'`, `admin_logins`), and for the owner's passkeys the two
  tables of `migrations/0009_admin_passkeys.sql` (`admin_passkeys`, `admin_once`: the package's `admin-signin/d1.sql` ends with them since kit 0.12.0).
- **The owner's passkeys are on** (`passkeys: true` in `adminSigninOf`, kit 0.12.0). A passkey is only a key to `/admin`: the money stays in the wallet.
  `POST /passkey/link` and `/passkey/unlink` need a live WALLET admin login of `RECEIVE_ADDRESS` (a passkey's login gets 403 `wallet_only`), and a link
  also needs the passkey's own signature of "Link this passkey to the ADMIN of <host>: ...". A linked passkey signs "ADMIN of <host>: sign in as ..." at
  `POST /passkey` and gets an admin login with `via: "passkey"`; the session reads the link on EVERY request with the current owner, so Remove or a new
  `RECEIVE_ADDRESS` ends it at the next request. A player's passkey signature (it names the host alone) never opens `/admin`. At most 10 passkeys. The
  guard's only change is the package's: a `via: "passkey"` session opens `/admin` only with `linkedTo` equal to the owner. Do not loosen it.
  `test/adminPasskeys.test.ts` pins all of this on the real Worker, and `test/adminConformance.test.ts` runs the conformance suite once more with the
  owner's login made by a linked passkey.
- **"Continue with Nanoterra"** (`nanoterra: { clientId, secret, site }` in `adminSigninOf`, kit 0.27.0) trusts Nanoterra with `/admin`, never with money.
  It is on while the game has its client id and secret; take the line away if the creator does not want it. Nanoterra answers only for the game's creator
  there and only about `RECEIVE_ADDRESS`; the login is `via: "nanoterra-admin"`, a word only the package writes. A PLAYER's sign-in from Nanoterra
  (`via: "nanoterra"`) never opens `/admin`. Both come back to `/nanoterra/callback`, so `src/worker/index.ts` asks `adminSigninOf(env).handle(req)`
  BEFORE `nanoterraConnect`. `test/adminNanoterra.test.ts` pins both on the mounted Worker.
- **Nobody signs in with NanChat**, on `/admin` or in the game: the package refuses it (since 0.39.1). Do not add it.
- The page (`src/client/admin.ts`) gives `mountAdmin` the package's `adminSignIn({ personCheck, passkeys, scheme, name, nanoterra })` and `adminSignOut()`
  (`/admin-signin/panel`), the card `cards: [ownerPasskeys({ scheme, name })]` (Settings, the "Passkeys" fold), and `header: { name: CONFIG.name }` (the panel's
  header). The panel's sheet (`/admin/style.css`) styles the sign-in: the page does not import `/admin-signin/style.css` (the player sheet's). `scheme` and `name` are the player sheet's own (`SCHEME`, `CONFIG.name`): never another scheme.
  The owner's passkey is offered on `*.workers.dev` too: it works on that address only, and the card says so. The passkey code and the purse load with `import()` from the game's own bundle only when a passkey
  is used, so the Content Security Policy (`script-src 'self'`) needs no change.

## Never change (without the creator's clear yes, and new tests)

These parts protect the creator's money and the players. If the creator asks to change one, explain
the risk first, then change it only with tests in `test/` that show the new rule.

1. **The payment check** (the package's shop: do not copy it back, do not wrap it with a looser one): exact amount, to the
   creator's address, a confirmed send, first seen after the order (less 2 minutes for clocks). One
   payment pays one order, once.
2. **The reservation** (the package's shop, on the UNIQUE `amount_lock` column of `orders`): no two waiting
   orders ever ask for the same amount. Amounts are clean (at most 4 decimals of XNO) because some
   wallets shorten longer amounts, and then a payment matches nothing.
3. **Amounts as text and BigInt** (the package's shop). Never use a float for an amount that is
   paid or compared. Round prices up, never down.
4. **Test mode** (the package's shop: its answer and its pay sheet; `RECEIVE_ADDRESS` and `TEST_MODE` in `wrangler.jsonc`): without a real address, or with
   `TEST_MODE` on, a pay screen shows **TEST MODE: DO NOT PAY**, no QR code, no address and no wallet
   link. A payment to an address nobody holds the key for is lost for good. Setting `TEST_MODE` to `off` to start selling
   is the creator's choice (`ai/SELL.md`): it changes no rule and needs no new test.
5. **The admin guard** (the package's `adminAccess`, used by the handler that `src/worker/admin.ts` makes; every `/api/admin/*` route is behind it, Game switches' too): only the
   creator's own `RECEIVE_ADDRESS`, signed in with Nano (or with a passkey that this wallet linked) within the last day, can read or change anything under `/api/admin`. **Do not copy the guard back into this repository and do not
   loosen it.** The part that is this game's own (the owner and the admin session) is in `src/worker/admin.ts`; `test/adminConformance.test.ts` runs the package's conformance suite
   against it, so a wrong cookie, a missing owner or a route outside the guard fails a test. **The admin login is its own cookie** (`admin`, made only by a wallet
   signature that `/admin` started on `/api/admin-signin`, or by a passkey the owner's wallet linked; the game's is `session`): the guard reads only the admin cookie, so a login made for
   the game (a wallet, or Nanoterra) can never open `/admin`, and an admin login is not a player. Keep it that way.
6. **Sign-in** (the player's: the package's `@nano133/nanoterra/player-signin`; the admin's: the package's `@nano133/nanoterra/admin-signin`; both check signatures with
   `@nano133/signin`): players sign in with a passkey, Berry Wallet or Nautilus. The signed text names the game's domain; only the browser that
   started a sign-in gets the session; one session per sign-in. The player's sign-in never makes an admin login, and it never reads, delivers or deletes
   an admin row (`scope = 'admin'`); the admin's never reads one of a player. Whichever wallet signs, only `RECEIVE_ADDRESS` opens
   `/admin`. **The passkey scheme** (`src/shared/scheme.ts`) is frozen after the first player (see "The shop and the player's sign-in"). **The admin's wallet text names the admin** (Berry: the `uri` is `/admin`, with no query: Berry Wallet refused `/admin?from=US` on a device test, 2026-10-27; Nautilus: the label is `ADMIN of <host> sign-in <code> from <country>`), an admin
   request lives 2 minutes (`ADMIN_REQUEST_MS`) and is delivered for one more minute (`ADMIN_DELIVER_MS`), NanChat is refused for the admin, and a request's kind (admin or game) is kept in the
   request's `scope` column (migration 0006, written when it starts; each sign-in reads only its own scope's rows: a request started for one scope can never make a login in the other,
   whatever the browser presents; a starter cookie that is not 64 hex characters is no starter); the admin's `session` also checks the row's scope. `test/adminSignin.test.ts` pins that a game signature never opens `/admin` and an admin one never makes a
   game session. Do not change any of it without that test. The admin's sign-in list keeps only a time, a two-letter country and a short browser name (the package's `shortBrowser`): never an
   address, an IP or a browser text.
7. **Security headers and CORS** (`src/shared/security.ts`, `src/worker/http.ts`): a strict Content
   Security Policy; calls that change something must come from the game's own pages. Do not loosen
   them to make a feature work: find another way.
8. **Secrets** (`NODE_API_KEY`, `TURNSTILE_SECRET`, `NANOTERRA_SECRET`): only in Cloudflare secrets or `.dev.vars`.
   Never in code, `wrangler.jsonc`, a commit, a log or a message. Never add a seed or a private key to
   this project: the game must stay watch-only.
9. **Sign in from Nanoterra** (the package's `@nano133/nanoterra/connect`, set up in `src/worker/nanoterra.ts`; the `via` column of `sessions`). The
   state and its `__Host-nanoterra-state` cookie, the code exchange, the press (`arrival: "press"`), "Sign in as <name>?", "Switch to <name>?",
   Continue and Not me are the PACKAGE's. **Never write or copy a state, a state cookie, a cookie reader, a token call, a compare, a screen or its
   forms into this game**, and never wrap the routes with a looser check. `test/connectConformance.test.ts` runs the package's conformance suite
   on this game's mounted Worker: it must pass unchanged. What the game owns, and its rules:
   - **The client id** (`NANOTERRA_CLIENT_ID`, a setting) and **the secret** (`NANOTERRA_SECRET`, a secret: see 8). The secret is exactly what
     Launch showed (`ns_` and 43 characters): the package answers "set up wrong" (500) for any other text, and "not set up" (503) for none.
     Never put a placeholder there, and never turn on the package's `localDevSecret` in this game. A test uses `connectTestSecret()`.
     Or "Connect my game" gives the game both, and it keeps them in D1 (`meta`, row `nanoterra-pair`); a secret set by hand
     wins. `withNanoterraPair` (`src/worker/index.ts`) comes before anything that reads the two settings. Never print or
     show that row, and never log `env` after that call.
   - **`signIn`**: the player's session for the address that Nanoterra proved, made by the package's player sign-in with the word `"nanoterra"`.
     That session NEVER opens `/admin` (the admin's own sign-in does): never make an admin login there.
   - **`session`** (the session in this browser, so a press can skip the screen), **`keep`** (the `nanoterra_players` row, the only place
     that saves the owned items) and **`enabled`** (the switch of `/admin`).
   - **Where the player goes after**: the package's default, `/` on this site. A different one is a fixed path in the code, never from a request.
   The package is stricter than the starter's old copy, and stays so: Continue and Not me only from the game's own page (with no Origin, only
   `Sec-Fetch-Site: same-origin`), a name with a control or direction character refused, the answer read up to 32 KB, 24 random bytes of state.
   The game is played at the root of its address (the routes answer there only). A page never holds the secret, and the code is never
   logged. Whatever the game gives a player (a look, a score, a prize) must not depend on a Nanoterra sign-in alone if it would be wrong to give
   it to whoever holds that name: show the signed-in name first, and make clear whose account it is before a payment.

## Good to know

- A late payment (after the 15-minute order) is recorded as **paid late**; the look is not given.
  The creator sends it back by hand. The game cannot: it has no key.
- Payments are found by the player's page (every 5 seconds, 2 minutes per check), by `/admin`
  ("Check payments" in Sales), and by a cron every 10 minutes.
- Prices: the median of CoinGecko, Kraken and KuCoin (no keys). CoinGecko's terms ask for "Powered by
  CoinGecko" on the pay screen: keep it.
- Workers Free allows 10 ms of CPU per request. One signature check takes about 0.4 ms (Berry Wallet,
  Nautilus); `src/worker/warm.ts` moves each kind's first-use cost to the Worker's
  start-up. `npm run bench:signin` measures it.
- The Nautilus app posts to `/api/signin/nautilus`.
  If a firewall rule (for example Bot Fight Mode) stands in front of the game, it must let it through.
- `/nano-game.json` is the listing for Nano Island. It never lists looks or prices.
- `window.__gemIsland.snapshot()` gives the game's state to automated browser checks (the place `x`, `y`, `z`, the camera's `yaw` and `pitch`, the `pixelRatio`).
