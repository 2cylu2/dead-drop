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

# Visual identity refinement — October 30, 2026

Presentation-only pass. Engine, room API, D1 schema, map topology, game timers and rules version are unchanged. See VISUAL_DESIGN.md for the palette, custom vector assets, typography, motion and optional audio decisions.

Verified in this pass:

- `npm test`: all 20 existing engine tests pass. `npm run build` and `npx tsc --noEmit` pass.
- `node tests/http.mjs`: full independent two- and eight-session matches both captured in round two in the recorded run; existing authorization, room isolation, concurrency, privacy, recovery and idempotency assertions pass.
- Actual browser eight-seat/twelve-district match: illustrated atlas, legal selection, private paper clues, saved-choice acknowledgment, trap-placement feedback and simultaneous reveal. Computed route animation was street-pulse during Resolution, with all routes treated equally, no hidden path indicated.
- Actual browser two-seat/six-district match: investigation, movement, prepared action selection and a round-three capture from legitimate historical clues; capture feedback, terminal Ghost marker, trail and case-closed presentation verified. One test HTTP session supplied the other seat. Automated test clients are not an in-game feature or human acceptance.
- Responsive checks measured 1280px desktop and 390px mobile viewports. The mobile page has no horizontal overflow, prioritizes the notebook above the map, and keeps the phase/action strip sticky. Text routes and labeled native controls remain available.
- Browser audio controls: off initially, explicit enable, volume adjustment, mute, and off again after reload. No audio context is created before opt-in. Cues are local synthesized notes, not downloaded music; no background loop. Browser console showed no errors/warnings in the recorded check.
- Inspected the loaded reduced-motion media rule: animation/transition/smooth-scroll are disabled, including hover transforms. An OS-level preference change and broader assistive-technology review were not performed.

Human enjoyment/balance, external-network testing, hosted compatibility/public deployment, and wider accessibility/audio-device review remain unverified. No new deployment or capacity claim is implied.

# Ambient audio and concise copy — October 30, 2026

- `npm test`: 29 passes (20 existing gameplay tests and nine new audio lifecycle tests). Audio checks cover default enabled startup, blocked autoplay followed by gesture resume, mute during a pending resume, independent music/cue controls, hidden-tab pause, zero volume, bounded live voices/schedulers and cleanup. Tests use an injected audio context/clock; they do not claim device-level audio quality.
- `npx tsc --noEmit` and `npm run build`: pass.
- `node tests/http.mjs`: complete two- and eight-client matches captured in round two; room isolation, privacy, simultaneous actions, authorization and duplicate-request checks pass after the copy changes.
- Browser: initial default was Sound ready while autoplay was blocked; the first interaction changed it to Sound on without a separate enable step. Verified master mute, persisted mute after reload, independent Background music checkbox, zero volume and restoration to 30% with music enabled. No browser/OS autoplay settings were weakened.
- Reviewed UI text, action descriptions, clues, notifications, public/private logs and error messages. Removed browser-profile/testing instructions from the player interface. Historical clue timing, capture prerequisites, trap timing and timeout behavior remain explicit. Root README now addresses hackathon judges, with accurate implementation and verification status; technical setup stays in app/README.md.
- Gameplay conditions, map topology, phase durations, win conditions and private-view permissions are unchanged. Engine/route edits update player-facing messages; expired-room wording does not disclose result details to nonmembers.

The final ambient score is original synthesized music with no external asset/service. Playback is attempted automatically, then resumed on a permitted user interaction if the browser blocks autoplay. Saved mute/music/volume preferences override defaults. Human listening across devices, broader accessibility review, human balance acceptance and public deployment remain outstanding.

# Investigation-only capture preparation — October 30, 2026

Approved rulesVersion=3: Investigate alone grants capture preparation. Traps report exact arrivals without preparing or restraining the Ghost; placement remains unrestricted by earlier investigations. Audio files and audio implementation are unchanged.

- `cd app && npm test`: 31 passes (22 rules tests and nine unchanged audio lifecycle tests). Updated overlapping-trap coverage proves preparation is preserved for a prepared owner and not granted to an unprepared owner. New cases cover a missed capture followed by a trigger (no preparation refund), later investigation restoring eligibility, and traps at uninvestigated destinations on both map sizes.
- `cd app && npx tsc --noEmit`, `npm run build`, and `git diff --check`: passed.
- `TEST_URL=http://127.0.0.1:8788 node tests/http.mjs`: independent two- and eight-session matches both reached Capture in round two. Authorization, room capacity, independent rooms, private state, revisions, simultaneous actions, duplicate requests and same-session recovery checks passed. The two-player trap-only participant remained unprepared.
- Browser checks on port 8788: new-player lobby wording, prominent selectable room code, copy-link success feedback, and same-seat recovery after the final server restart. Narrow-layout inspection found no horizontal overflow at the observed 278 CSS-pixel viewport; the code remained legible. Restored the viewport override after testing.
- Updated action descriptions, capture prerequisites, trap notifications, historical clue text, public terminology, metadata, README and current rules. Removed repeated brand taglines and the duplicate lobby header invitation controls. Invite links still use the current origin and room code; public Sites access/backend compatibility remains unverified.

Human balance/unassisted-learning tests and public deployment/external-network acceptance remain outstanding. No balance, public hosting, or real-human eight-player acceptance result is claimed.
