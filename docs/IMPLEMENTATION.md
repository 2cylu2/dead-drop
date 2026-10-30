# Local implementation notes

The October 29 local-first request supersedes the hosted-first sequencing for this milestone. Use the supported Sites Vinext starter in `app/`, request-scoped routes, local D1, conditional room updates and guest cookies. Hosted compatibility and human acceptance remain unverified; no publication is requested.

Guest identity is an opaque HttpOnly cookie (Secure on HTTPS; HTTP loopback is the local exception), hashed before persistence. A session may hold one seat in each room. All gameplay remains server authoritative. No bots are included.

Operational limits: 200 retained rooms, ten room creations per guest per hour, 100 chat/events per room, 5 chat messages/10 seconds, bounded request payloads and idempotency records. Local D1 and session cookies persist across server restarts. Presence writes are coalesced at 15 seconds. Explicit active-match leave marks a seat disconnected; a subsequent authorized request reconnects it.

No rules changes are intended. The UI saves drafts explicitly; only a successful acknowledgment counts. Lock submits and freezes the selected valid choice atomically, using the current draft revision. Stale tabs must synchronize before resubmitting.

## October 30 revision

The latest user implementation request approves the recommended first revised prototype. GAME_RULES and GAME_DESIGN now supersede the October 29 mechanics. Keep the existing local Sites/D1 architecture and publication boundary. Rename the internal decision phase to Planning, displayed as Choose your move; Resolution displays What happened. Use rulesVersion=2 to prevent old persisted matches from running under mixed rules: authorized access to a legacy room explains that a fresh room is needed, without exposing or rerolling its state.

Implementation clarifications recorded before coding: half-map excludes exactly 3/6 districts; preparation persists but never stacks and is private; all simultaneous capture attempts spend it; a triggered trap report is stamped after that round's movement and describes the upcoming round. All overlapping traps trigger before untriggered traps age/expire on their second movement. New traps arm before the current round's Ghost movement. No movement or triggers after terminal outcomes. Final-round traps remain legal but explicitly warn they have no remaining movement to catch. New twelve-map district names are presentation choices, with numbered ring adjacency unchanged.
