# DEAD DROP — MVP Milestones and Acceptance

## 1. Completion criterion

> Design and build a live multiplayer game at a public link, with rules a new player can pick up without you explaining them.

Every gate below requires evidence. Consult VERIFICATION.md for recorded runs; listing a check here does not mean it passed. Automated clients may test infrastructure, but do not substitute for human gameplay acceptance.

## 2. Milestones

| Milestone | Deliverable | Exit evidence |
|---|---|---|
| 1. Sites proof | Supported server route, D1 room/version, secure guest membership, two independent clients | All compatibility gates in `DEPLOYMENT.md`, including conflicting writes and database-time cutoff |
| 2. Room foundation | Create/join/readiness/start, public chat, room isolation, reconnect, bounded retention | Capacity/start/join races, unauthorized reads, and session recovery pass |
| 3. Complete engine | Six-round map/actions/clues/traps/preparation/Ghost movement and terminal outcomes | Deterministic engine tests and full headless matches pass |
| 4. Complete interface | Map, notebook, planning, countdown, resolution, inline guidance, results | Every control works end-to-end on desktop/mobile; stale requests and connection loss are clear |
| 5. Public acceptance | Published full game with human matches and load/privacy review | Required human and external checks below pass; actual hosting usage recorded |

A reasonable planning allowance is several focused development days plus time to recruit human testers. Do not commit to a weekend deadline or mark a milestone complete without its exit evidence. Do not work on deferred mechanics while a core gate fails.

## 3. Automated checks

### Engine

- Every map edge, stay, illegal jump, shared district, and both Ghost tiebreak cases.
- Starting assignment and six/twelve-district scaling at 2–8 players; Ghost can overlap a starting hunter.
- Exactly one Opening clue and at most one Investigate clue per hunter/round.
- Opening excludes half the map’s districts, all distinct and non-Ghost; Investigate includes the Ghost and a valid alternative not excluded by that round's opening clue.
- Clue ordering does not encode the real district; all historical observations remain true at their stamped time.
- Simultaneous hunter movement precedes captures; every capture uses the same Ghost snapshot.
- Single capture, shared capture, incorrect captures, and noncapturing hunters in the Ghost's district.
- Investigate occurs only when capture has not ended the match; Ghost moves once in continuing rounds and never after a terminal result.
- Preparation before Capture, spending on every attempt, persistence without stacking, and timeout preservation.
- One private trap per hunter, replacement, two-movement expiry, entry-only activation, overlapping reports, no preparation granted or replenished on trigger (existing readiness is preserved), and no terminal movement/activation.
- Correct escape after round six, no score/tiebreaker, correct final path, and explicit abandonment.

### Networking, deadlines, and concurrency

- Two rooms with distinctive private values: no cross-room read, write, chat, or snapshot leakage.
- Exactly eight seats under concurrent joins; no ninth seat; join/start and readiness races.
- Forged session/player IDs, host-only requests, unknown room codes, and logical expiry.
- Repeated action IDs, same ID with changed content, two tabs editing, stale draft versions, and lock immutability.
- Deadline boundaries just before, exactly at, and after cutoff; delay a candidate between read and write to test the database-time guard.
- Concurrent sync/last-lock/timeout requests resolve exactly once; no duplicate clues, moves, or wins.
- Conflict retries preserve random choices and never acknowledge uncommitted candidates.
- Connection loss before and after acknowledgment, reload, service restart, and recovery of own pending choice/notebook.
- Everyone closes the room, then returns before expiry: resolve one elapsed phase and give the next phase a fresh window; do not skip several rounds.
- Everyone returns after expiry: reject revival; label abandonment accurately.
- Duplicate tabs, approximate presence, host reassignment, hidden-tab throttling, and bounded logs/idempotency retention.

### Security and privacy

Inspect actual JSON, HTML, errors, caching, and logs, not just rendered panels. Use distinctive secret markers per hunter and room. A member must never receive another notebook, unrevealed choices, Ghost location/path during play, internal random state, or credentials.

Verify same-origin/CSRF protection, cookie security, text escaping, persistent rate limits, room-creation limits, and uncached personalized routes. Terminal path disclosure must not publish others' private notebooks.

## 4. Human acceptance

- **Two-player match:** two humans on separate browsers/devices finish with no facilitator. Both can explain movement, clue timestamps, capture, and Ghost movement using only the interface.
- **Three–four-player match:** exercise social play and compare investigation with repeated blind captures.
- **Eight-player match:** eight humans finish; record capture coverage, clue pooling, chat usability, shared wins, action choices, and confusion. This check is mandatory.
- **Concurrent rooms:** run an eight-player room and a two-player room simultaneously with no leakage or interference. Broaden load only when measured contention/usage warrants it.
- **Remote play:** players on separate networks complete a game using in-game chat, without external communication being necessary.
- **Recovery:** interrupt a participant's network during Planning; recover the same seat, notebook, and acknowledged submission without developer intervention.
- **Unassisted learning:** at least two unfamiliar groups learn from the game and finish. Record every clarification they seek; fix recurring confusion.
- **Accessibility:** keyboard-accessible controls and a text alternative to the map; mobile notebook/chat remain usable; state does not depend on color alone.

Dominant blind-capture strategies at eight players, an unused Investigate action, confusing historical clues, or consistently unsatisfying two-player play are balance failures. Revise the smallest rule involved, document it, and repeat the affected tests. Do not call a technically functional but deduction-free game complete.

## 5. Public and cost acceptance

Open the actual deployed URL signed out on a separate network. Create, join, and finish a real match while the developer's computer is offline. Verify that the complete backend is hosted, the audience is public, the database survives requests/redeployment as tested, and actual usage remains within the agreed no-additional-charge boundary.

Normal visible-client updates should arrive within one three-second polling interval plus network time; use five seconds as the initial normal-network acceptance target. Record failures rather than hiding them with local optimistic outcomes. No concurrency/room capacity is claimed before measurement.

A homepage, private preview, successful build, or successful deployment tool response does not establish multiplayer acceptance.

## 6. Evidence to record

For each milestone, record date, application/version, environment, player/client count, expected outcome, actual outcome, and pass/fail/not-run status. Link exact automated test commands/results once they exist. Public release notes must state remaining limitations and the date/account assumptions behind free hosting.

## October 30 revision gates

Apply current GAME_RULES.md when older checklist wording differs. Test immediate 75-second decisions, no acknowledgment gate, rejection of voluntary Wait and unprepared Capture, early all-lock closure, private trap/preparation state, fresh-match randomness versus reconnect stability, final-round trap warning, and plain-language desktop/mobile onboarding without a How to play button. Old verification evidence describes the old version only. Human and hosted checks remain mandatory before a full release claim.
