# DEAD DROP

**A multiplayer game of deduction, bluffing, and pursuit.**

The Ghost is a fugitive hiding somewhere in the city. Follow your private clues, outsmart your rivals, and be the first to capture them. Play with **2–8 friends** in your browsers, with up to six rounds per match.

Play here: https://dead-drop.clu37.workers.dev

## How to play

Create a room, share its invite link or room code, and press Ready. The host starts once everyone is connected and ready.

Each round, read your private clue, choose to stay or move to a connected district, and select one action:

- **Investigate:** receive a clue naming two possible districts and prepare one capture attempt for a later round. Investigation works from any district.
- **Set Trap:** watch your chosen district for the next two Ghost moves. If the Ghost enters, you receive its exact arrival location. Traps do not restrain the Ghost or prepare a capture; you can have one active trap at a time.
- **Capture:** use your preparation to attempt a capture in your chosen district. A miss means you must investigate again before another attempt.

Choices stay secret until they resolve together. Each round lasts up to 75 seconds and ends early when everyone locks in. Without a locked choice, your last saved choice counts at the deadline; without a saved choice, you stay and take no action.

The first successful capture ends the game. Players who capture the Ghost in the same round share victory. If nobody captures them within six rounds, everyone loses. The city has six districts for 2–4 players and twelve for 5–8.

## What makes it different

Clues are truthful; claims in chat may not be. Share evidence, keep it secret, or mislead your rivals. The Ghost moves one step between continuing rounds toward the neighboring district with fewer players, choosing the lower district number on a tie. That public rule lets players predict its route and influence it through their positions.

The prototype includes independent networked rooms, simultaneous server-authoritative actions, private notebooks and traps, in-room chat, same-browser reconnection, and randomized match setups. Its noir city, responsive interface, reduced-motion support, and adjustable ambient audio support play on desktop and mobile. Sound is enabled by default; browsers may require an interaction before playback.

## Run locally

Requires **Node.js 22.13 or newer** and npm. From the repository root:

```sh
cd app
npm ci
npm run build
```

On a **fresh local database only**, apply the initial migration:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_talented_roulette.sql
```

Then start the game:

```sh
npm start -- --port 8787
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787). Rebuild and restart after source changes. No API key is needed. Keep `app/.wrangler/state` to retain local rooms and sessions; do not replay the initial migration on an existing database.

The app uses TypeScript, React/Vinext, Worker routes, and D1. Local addresses are only accessible on your computer. Public multiplayer requires hosting the complete application and database; a public Sites deployment has not been verified.

## Checks and project status

From `app/`:

```sh
npm test                # 22 rules tests and 9 audio lifecycle tests
npx tsc --noEmit
npm run build
npm run test:http      # requires the server running on port 8787
```

Local verification covers two- and eight-client matches, private information, independent rooms, concurrent actions, and reconnection. Human balance tests, broader accessibility review, and public deployment remain outstanding. See [verification notes](docs/VERIFICATION.md) for the checks actually performed.

[Application setup details](app/README.md) · [Game rules](docs/GAME_RULES.md) · [Deployment plan](docs/DEPLOYMENT.md)
