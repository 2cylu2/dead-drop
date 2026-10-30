# Local implementation notes

The October 29 local-first request supersedes the hosted-first sequencing for this milestone. Use the supported Sites Vinext starter in `app/`, request-scoped routes, local D1, conditional room updates and guest cookies. Hosted compatibility and human acceptance remain unverified; no publication is requested.

Guest identity is an opaque HttpOnly cookie (Secure on HTTPS; HTTP loopback is the local exception), hashed before persistence. A session may hold one seat in each room. All gameplay remains server authoritative. No bots are included.

Operational limits: 200 retained rooms, ten room creations per guest per hour, 100 chat/events per room, 5 chat messages/10 seconds, bounded request payloads and idempotency records. Local D1 and session cookies persist across server restarts. Presence writes are coalesced at 15 seconds. Explicit active-match leave marks a seat disconnected; a subsequent authorized request reconnects it.

No rules changes are intended. The UI saves drafts explicitly; only a successful acknowledgment counts. Lock submits and freezes the selected valid choice atomically, using the current draft revision. Stale tabs must synchronize before resubmitting.
