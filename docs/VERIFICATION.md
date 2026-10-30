# Local verification — October 29, 2026

Environment: macOS, Node 22.21.1, supported Sites Vinext 1.0.0-beta.5 starter, Wrangler 4.92.0, local D1. The application is local-only; no Site has been registered, published, or charged.

## Passed

- `cd app && npm run build`: complete Worker/frontend build.
- `cd app && npx tsc --noEmit`: TypeScript checks.
- `cd app && npm test`: seven deterministic engine tests, covering 2/8-seat setup and full six-round escapes; truthful ordered Intelligence/Investigate clues; private views; single/shared capture; no post-capture investigation/movement; stay/neighbor/illegal movement; disconnected hunter counts; both Ghost tiebreak cases; draft revisions; immutable locks; exact deadline rejection; and single-boundary overdue recovery.
- `cd app && npm run test:http`: independent HTTP clients against http://127.0.0.1:8787. Passed guest sessions, unauthorized-room/host/start rejection, readiness, no-store responses, hidden Ghost/path isolation, independent rooms/chat, concurrent 9-client capacity contention admitting exactly 8, real Intelligence deadlines, saved drafts, stale revisions, invalid destinations, idempotent and immutable locks, private investigations, simultaneous 8-seat Capture resolution, and terminal path reveal.
- Local D1 initial SQL migration applied successfully. Actual browser page load, create/readiness/leave controls, and same-seat recovery with readiness retained after a full server stop/start and browser reload verified.

The automated eight-seat capture deliberately covers all districts to test resolution. It is not evidence that deduction is fun or balanced. Automated clients are not available as in-game bots.

## Outstanding

Human 2-, 3–4-, and 8-player acceptance, remote multi-network play, unassisted learning, wider accessibility review, production abuse/load limits, hosted D1 concurrency/cutoff proof, and public deployment are not run. Artificially delayed database-write boundary testing is not yet exercised against hosted D1. No public-release or balance-completion claim is made.

# Revised prototype verification — October 30, 2026

Current rulesVersion=2 supersedes the October 29 game mechanics. Same local runtime/D1 architecture; no publication performed.

Passed on this revision:

- `cd app && npm test`: 20 tests covering every player count 2–8, six/twelve-district rings, distinct starts, immediate 75-second choices, truthful scaled opening/investigation clues, complete six-round escapes, preparation gating/spending/persistence, single/shared captures, simultaneous resolution, entry-only traps, overlapping triggers, second-movement triggers, replacement and expiry, terminal ordering, private snapshots, deadline boundaries and fresh-seed variation.
- `cd app && npx tsc --noEmit` and `npm run build`: passed.
- `node tests/http.mjs`: independent two- and eight-session matches both reached Capture (rounds three and two respectively in the recorded run). Checked concurrent 8-of-9 lobby capacity, host/start/readiness authorization without acknowledgment, opening Capture and voluntary Wait rejection, stale/invalid drafts, duplicate/final locks, private preparation/trap handling, room isolation, complete terminal path reveal, fresh-room reset and concurrent create idempotency, plus cross-origin rejection.
- `node tests/http.mjs --deadline-recovery`: run across a full server stop/start during the normal 75-second window. Saved draft, identity and notebook survived; concurrent overdue requests resolved once; accepted investigation counted, absent choice defaulted to stay/no action, preparation carried forward, and the next round got a fresh full window.
- Browser QA on the actual server: lobby readiness without a checkbox/help button, twelve-district match, unavailable Capture explanation, Set Trap selection/save/lock, early simultaneous reveal, trap expiry explanation, Investigate preparation and reload recovery. Seven clearly named HTTP test sessions supplied the other seats for this UI check, not in-game bots. Mobile DOM measurements at 390px: no horizontal overflow, notebook above the board, working action shortcut; desktop two-column layout also inspected. Larger body/clue text and text map connections retained.

Remaining: human balance/enjoyment and unassisted-learning acceptance at all required group sizes; wider accessibility review; hosted D1 delayed-write proof; public deployment/external-network acceptance and actual hosting usage. These automated infrastructure checks do not establish those outcomes. A fresh room is required for old prototype sessions; old stored matches are never run using mixed rules.
