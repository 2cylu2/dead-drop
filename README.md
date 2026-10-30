# DEAD DROP

A live multiplayer deduction and bluffing game for 2–8 human players.

Find the Ghost in a six- or twelve-district city. Read private clues, talk or bluff in public chat, and secretly choose where to move and whether to investigate, set a trap, or use a prepared capture. Everyone acts together. Successful capturers win; if the Ghost escapes after six rounds, nobody wins.

## Acceptance criterion

> Design and build a live multiplayer game at a public link, with rules a new player can pick up without you explaining them.

The first release must be a complete playable game, including networking, private information, reconnection, readable rules, and externally verified public deployment. A polished homepage is not sufficient.

## MVP scope

- Multiple independent rooms, each with 2–8 human players.
- Six districts for 2–4 hunters, twelve for 5–8; move to a neighbor or stay.
- Truthful, timestamped private clues and public chat where players may bluff.
- Simultaneous Investigate, Set Trap, or prepared Capture decisions.
- One public Ghost movement rule; no hidden behavior catalog.
- At most six rounds, with shared victory for simultaneous successful captures.
- Responsive interface, contextual rules, submission feedback, and reconnect recovery.
- Sites server routes and D1 storage, with short HTTP polling for live updates.

The target duration is approximately 5–8 minutes; captures can end a match sooner. Equal enjoyment at two and eight players is a playtest goal, not an established result.

## Hosting and cost

Use the platform-provided Sites address, no custom domain, and no external backend or AI API. D1 is required for trusted durable multiplayer state; browser storage cannot replace it.

As checked October 29, 2026, [official Sites documentation](https://learn.chatgpt.com/docs/sites) states that hosting is free through December 31, 2026. From January 1, 2027, metering and plan allowances apply. Creation requires eligible account/workspace access. This is a no-additional-hosting-cost target under the current offer, not a promise of a free ChatGPT subscription or permanently free hosting. See [deployment requirements](docs/DEPLOYMENT.md) for gates and cost controls.

## Read before development

1. [AGENTS.md](AGENTS.md) — agent workflow and acceptance requirements.
2. [Game design](docs/GAME_DESIGN.md) — experience and scope.
3. [Game rules](docs/GAME_RULES.md) — authoritative MVP gameplay.
4. [Technical design](docs/TECHNICAL_DESIGN.md) — server authority, D1 concurrency, and polling.
5. [Deployment](docs/DEPLOYMENT.md) — Sites compatibility, cost, and publishing gates.
6. [Acceptance plan](docs/ACCEPTANCE.md) — milestones and required evidence.

## Development sequence

Prove Sites server routes, D1 conditional writes, guest sessions, and two independent browser clients before building gameplay. Then implement the pure game engine, complete the interface, and run human and external deployment acceptance tests. Do not infer hosting compatibility from documentation alone.

## Local setup

The playable application lives in `app/`. Node.js 22.13 or newer is required.

```sh
cd app
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_talented_roulette.sql
npm start -- --port 8787
```

Apply the migration only once to a fresh local database. Open **http://127.0.0.1:8787**. Create a room, then join its code from another browser profile or private window. Tabs in the same profile share one hunter. Every hunter presses Ready; the host starts. Each round has one up-to-75-second choice window and a six-second reveal. All locks end the choice window early.

For source editing after database initialization, use `npm run dev -- --port 5173`. Built previews require rebuilding and restarting after edits. D1 data and same-browser guest sessions survive server restarts. No credentials or paid service are required for local play. See [application setup](app/README.md).

Run `npm test` in `app/` for deterministic engine tests. With the server running at port 8787, `npm run test:http` checks independent networked clients, concurrency, authorization, private views, and match resolution. Automated clients test infrastructure; human gameplay acceptance remains outstanding.

## Current milestone

The complete core loop works locally: create/join, readiness without a checkbox, public chat, private clues/traps/preparation, movement, saved choices, locked simultaneous actions, prepared capture/shared capture, Ghost movement, six-round escape, results, and same-browser recovery. Local D1 is durable and server-authoritative. The local-first request defers hosted compatibility and publication. See [implementation decisions](docs/IMPLEMENTATION.md) and [verification evidence](docs/VERIFICATION.md). No public deployment or human balance acceptance is claimed.
