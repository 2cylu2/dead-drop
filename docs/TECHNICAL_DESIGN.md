# DEAD DROP — MVP Technical Design

## 1. Architecture proposal and gates

Use a Sites-supported TypeScript frontend and request-scoped server routes, plus a single Sites-managed D1 database. Begin with the current supported Sites starter rather than assuming arbitrary Next.js or Node server compatibility. Keep the rules engine independent of framework and storage.

Clients send authenticated HTTP commands and poll for player-specific snapshots. This is real networked multiplayer with simultaneous server-resolved decisions. The MVP does not need Socket.IO, persistent WebSockets, Durable Objects, Redis, a conventional Node listener, an external database, or a background job service.

This is a proposed implementation architecture, not a tested deployment. Before gameplay implementation, prove hosted D1 conditional writes, concurrent requests, anonymous session cookies, uncached private responses, public access, and expiry recovery. If a required primitive fails, report the observed failure and smallest alternative. Do not silently replace server authority with browser state or introduce a paid backend.

## 2. Components

- **Browser:** map, chat, notebook, inline guidance, planning inputs, countdown, and connection feedback.
- **Sites routes:** guest sessions, room membership, validated commands, synchronization, and server-only view construction.
- **Pure engine:** legal movement, phase advancement, frozen simultaneous resolution, clue generation, Ghost movement, and victory.
- **D1 repository:** durable room records, sessions, conditional writes, expiry, and bounded cleanup.

Random input and time must be injected into the pure engine for repeatable tests. All game generation and validation run server-side; no AI API is needed for clues or Ghost behavior.

## 3. Canonical state and player views

One room record contains the authoritative match state and a monotonically increasing version. Keep roster, current positions, phase identifier, deadline, pending choices, issued clues, hidden Ghost state/history, private preparation/traps/trap reports, rules version and map size, bounded chat/event logs, expiry timestamps, and idempotency results together for atomic room updates.

Never serialize that record directly. Construct explicit allowlisted views:

1. Public room facts permitted by `GAME_RULES.md`.
2. Only the requesting member's clues and submission/acknowledgment details.
3. Terminal Ghost path only after capture or escape.

Exclude other members' choices before reveal, their notebooks, internal random state, session credentials, and storage details. Use `Cache-Control: no-store` on all personalized responses and avoid framework caching of identity-dependent routes. Test actual HTTP responses, rendered HTML, error bodies, and logs.

## 4. Atomic updates and concurrent requests

Do not rely on in-memory locks or a single Worker instance. Different requests can run in different instances.

Use one D1 conditional update per room mutation: replace the candidate state only when the stored room version and expected match/phase identity still match the version read. Increment the version on success. Check the affected-row result; a failed conditional write is not an accepted action.

On a conflict, reload authoritative state, revalidate, and retry a bounded number of times. Return a retryable failure if contention persists. Never acknowledge or expose candidate effects before persistence succeeds. Use a current authoritative read path; if replicas are enabled, use the appropriate D1 consistency/session mechanism rather than assuming a stale read is current.

The first hosting milestone must demonstrate the precise D1 SQL and result semantics used for this compare-and-swap pattern. The engine must not assume that separate SELECT and UPDATE statements form an implicit transaction.

Every mutation includes a request ID scoped to the authenticated session plus expected room/match/phase identifiers. Keep processed results with the same atomic state update. A retry with the same ID and payload returns the original outcome; reuse with different content is rejected. Retain match action IDs through result expiry. Bound/rate-limit chat and synchronization request histories separately so polling does not grow state forever.

Generate clue candidates from persisted server random state, committing the new random state and clues together. Retrying a request must not reroll an issued clue, Ghost start, or hunter setup. Simultaneous capture uses one frozen snapshot, never arrival order.

Use a database uniqueness constraint for room codes. Enforce lobby capacity, readiness, start, and membership changes with the same conditional room update so two concurrent joins cannot create a ninth seat or race a start.

## 5. Command surface

The exact route names may follow the starter, but support these operations:

| Operation | Authorization and behavior |
|---|---|
| Create/join lobby | Guest session; validate room code/name/capacity; return membership only after commit |
| Ready/start/leave | Membership; host check for start; enforce lobby rules |
| Synchronize room | Membership; advance at most the due phase boundary, update presence when needed, return own view |
| Save/lock choice | Membership and current 75-second Planning phase; validate destination/action, deadline, draft version, and lock |
| Send chat | Membership, text limits, and persistent rate limits |

Use POST for synchronization because it may advance state. Read-only GET responses must not secretly perform gameplay mutations. Return authoritative version, phase identity, server time, and deadline with each snapshot. Ignore out-of-order responses on the client. An uncertain network acknowledgment means retry the same request ID or synchronize, not assume success.

## 6. Sessions and authorization

Evaluate Sites-provided identity first. Public play should not require visitors to create a ChatGPT account. Optional Sign in with ChatGPT is documented, but guest room membership still needs its own authorization.

For the MVP, use a cryptographically random opaque guest credential in a Secure, HttpOnly, SameSite cookie, with a server-side hashed session record. Bind room membership to that authenticated session, not a supplied player ID or display name. Keep guest credentials out of URLs, client bundles, chat, logs, and room snapshots.

Creating a session and joining a room may be separate operations: an orphan session is harmless, but a join is successful only after the room mutation commits. Never expose a seat's private view based solely on an uncommitted join attempt.

Verify cookie handling on the actual public Sites origin. Validate request origin/CSRF protection for writes. Apply server-side request/text limits and room-creation/join throttling. Do not trust forwarded identity headers unless they are guaranteed by the Sites access boundary. Membership checks apply to reads, chat, synchronization, and writes alike. Host permission is checked server-side.

The same valid session can use multiple tabs; both represent one seat. Use draft revision checks so a stale tab cannot silently overwrite an acknowledged edit. Locked choices cannot change. Cross-device recovery and spectator roles are deferred.

## 7. HTTP polling and presence

- While visible and connected, poll the active room approximately every three seconds, with jitter and no overlapping poll from a tab.
- Immediately synchronize after actions and on reconnect/visibility restoration. Use exponential backoff on failures and slow or suspend polling in hidden tabs.
- The server response is authoritative; the browser never resolves a match locally.
- Use room versions to avoid rerendering unchanged state and bound returned chat/event history. Do not promise that unchanged polling consumes no hosting/database usage.
- Coalesce presence writes to at most once per member every 15 seconds. Treat a member as disconnected after 30 seconds without contact; this affects host transfer, not match membership.
- Show a connection warning when updates are stale. Presence is approximate; action deadlines and authorization are not.

Three-second polling is the live-update target, not a claim of subsecond transport. At eight visible clients it generates approximately 160 polls per minute per room before action requests. Measure load and quota usage; no load capacity has been established.

## 8. Request-driven deadlines

Persist phase IDs and absolute deadlines. Client countdowns are presentation only.

On every authorized room command/synchronization:

1. Check logical room expiry first; expired rooms cannot be revived.
2. If a phase is overdue, close it using acknowledged choices and documented defaults before considering a phase-specific command.
3. Commit the resulting transition through the conditional room update.
4. Give the next timed phase a full duration from its committed transition time. Do not repeatedly catch up across several unobserved phases.

Planning closes early when the final hunter locks. Resolution is computed atomically when Planning closes, including movement, preparation spending, captures, investigation clues/readiness, trap placement, Ghost movement, and private trap activation/expiry. A continuing room enters the six-second Resolution display; its deadline leads to the next 75-second Planning phase and that round’s opening clues.

Enforce the Planning cutoff in the conditional database write using authoritative database time, not merely a timestamp checked before an await. Prove the supported time expression in the hosting milestone. Equality is late. A pre-deadline candidate that commits after the cutoff must fail and be reprocessed against the closed phase. Guard deadline transitions against early execution too.

When all browsers close, no process keeps running and no background execution is promised. An unexpired room recovers on the next authorized request according to `GAME_RULES.md`. This is an explicit MVP lifecycle choice, not an assumption that timers survive suspension.

## 9. Persistence and bounded retention

Persist state before acknowledging actions; service restarts must preserve issued clues, pending choices, phase/deadline, results, membership, and idempotency records. Session identity is retained through the room's logical lifetime. Same-browser recovery must work after a reload and service restart.

Keep at most the most recent 100 chat messages and 100 public events in each room snapshot. Bound text lengths and room creation. Do not prune current-match idempotency facts needed to prevent duplicate actions. The six-round match and three actions bound gameplay state naturally.

Enforce logical expiry on every room access: 30 minutes of inactivity for lobbies/active matches, 15 minutes for results. Unauthenticated probes do not refresh activity. Perform bounded physical cleanup on room creation/access; no scheduled cleanup service is required. Cap retained rows/room creation under load and reject new rooms clearly if a safe storage/usage budget is reached. Expiry alone does not guarantee physical deletion during zero traffic.

## 10. Implementation order and checks

Follow `ACCEPTANCE.md`. Start with a hosted two-client concurrency/session proof, then a complete tested engine, then the full interface. Test private-state isolation from the first milestone.

Document actual install, local D1 migrations, test, build, preview, and publishing commands once selected. Keep schema migrations append-only, environment values outside source, and local D1 separate from hosted D1. No deployment or test result is implied by this design.

## October 30 rules compatibility

GAME_RULES.md supersedes old phase/action details. New rooms use rulesVersion=3; legacy snapshots are not upgraded in place or resolved with new mechanics. One 75-second Planning window and six-second Resolution replace the separate Intelligence window. Public views exclude other members’ preparation, traps, trap updates and reports. No schema migration is needed for fields stored in the room snapshot JSON. Session and room persistence, conditional writes, deadline guards and hosting gates remain unchanged.

## Approved capture clarification — October 30

New rooms use rulesVersion=3. Only Investigate grants capture readiness; trap triggers give an exact private arrival report and leave readiness unchanged. Traps remain entry-only surveillance, with one active trap per player, two movement checks, and no previous-investigation placement requirement. No immobilization, equipment, map, timing, or architecture changes. Existing version-2 rooms require a fresh room rather than mixing rules. Audio remains unchanged.
