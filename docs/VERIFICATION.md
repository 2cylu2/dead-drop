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
