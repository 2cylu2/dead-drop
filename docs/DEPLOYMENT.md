# DEAD DROP — Sites-First MVP Deployment

## 1. Target and cost boundary

Host the complete MVP on ChatGPT Sites: frontend assets, request-scoped server routes, and Sites-managed D1. Use the platform-provided public address. Do not require Render, Railway, Vercel, paid databases, an AI API, custom domains, or the developer's computer to stay online.

The goal is no additional hosting charge under the current Sites offer and eligible account. This does not mean a free ChatGPT subscription, unrestricted account availability, unlimited traffic, or permanently free hosting.

Official documentation checked October 29, 2026 states that hosting is free through December 31, 2026, with plan-allowance metering from January 1, 2027. It also describes storage base fees and usage charging after metering begins. Enterprise terms can differ.

Source: [Sites hosting and pricing](https://learn.chatgpt.com/docs/sites).

## 2. Documented capabilities and selected dependencies

| Capability | Documentation finding | MVP use |
|---|---|---|
| Website hosting | Sites hosts compatible websites/apps/games | Browser interface and assets |
| Backend runtime | Installed official Sites skill specifies Cloudflare Workers and a supported starter | Request-scoped routes; no conventional persistent Node process |
| Durable structured storage | Sites documents D1 | Authoritative room/session records |
| HTTP/HTTPS | Documented | Authenticated commands and short polling |
| WebSockets | Documented, but game-specific lifecycle/limits unverified | Not required |
| Sign-in | Optional ChatGPT sign-in on public Sites | Evaluate platform identity; guest play remains the MVP requirement |
| Public audience | Available when enabled for the account/workspace | Signed-out external players must be tested |
| Secrets | Hosted environment values supported | Server-only configuration if needed |
| Background timers/room actors | No complete provisionable path verified in this review | Not required; persisted request-driven deadlines |

Sources:

- [Sites overview, limits, and pricing](https://learn.chatgpt.com/docs/sites).
- [Data and connections](https://learn.chatgpt.com/docs/sites/data-and-connections).
- [Publishing and sharing](https://learn.chatgpt.com/docs/sites/publishing-and-sharing).
- [Site management and runtime values](https://learn.chatgpt.com/docs/sites/managing-a-site).
- The installed `sites:sites` skill and its storage/identity references govern actual source preparation and deployment. Read the current skill at implementation time; do not assume this repository contains the platform SDK.

These findings establish candidate primitives, not a verified deployment. Sites documentation does not establish the guest-cookie behavior, latency, concurrency capacity, or exact conditional-write semantics of this application.

## 3. Mandatory compatibility milestone

Before implementing the game, exercise a minimal hosted room using the supported Sites starter and current publishing workflow:

1. Server routes execute on the hosted Site, with no dependency on the local computer.
2. D1 persists an update across separate requests and a version redeployment/restart where testable.
3. Two clients contend for the same version: exactly one conflicting conditional write succeeds. The affected-row result is reliable.
4. An authoritative database-time predicate rejects a Planning write at/after its deadline, including an artificially delayed pre-deadline request.
5. A public signed-out visitor can obtain and reuse a secure guest session cookie. Membership cannot be forged with a player ID, name, or room code.
6. Private responses are uncached and contain only that member's permitted state.
7. Two independent rooms remain isolated and concurrently usable.
8. An overdue room recovers through an authorized synchronization request, without a background job or client-authoritative transition.
9. Current account permissions allow public publishing and the intended no-additional-charge usage.

Record date, starter/runtime versions, public test URL, observed results, and any unverified behavior. No compatibility milestone has been executed yet. A failed gate blocks the affected implementation; it does not authorize replacing real networking with simulated players.

## 4. Cost and usage controls

- Use one D1 database, no R2 uploads, no external API, and no custom domain.
- Poll about every three seconds in visible active tabs, back off failures, and slow/suspend hidden tabs. Do not write unchanged room state for every read.
- Eight visible clients generate about 1,600 polls over ten minutes, before actions/assets. This is an estimate, not measured usage or a capacity guarantee.
- Keep room snapshots/logs bounded; enforce expiry and bounded opportunistic cleanup. Reject excessive room creation and chat.
- Measure traffic, write contention, storage, and hosting usage in the compatibility/load milestones. Set a supported usage/spend limit if available; do not assume a hard billing cap exists.
- If usage would exceed the user's zero-additional-charge boundary, restrict new rooms or take the Site offline with a clear explanation. Do not silently enable billing.
- Recheck published pricing before January 1, 2027 and before any deployment after that date. Database-backed hosting may consume allowance even with little traffic.

## 5. Publication sequence

1. Complete local engine, security, and concurrency tests, then the hosted compatibility milestone. Preserve the private Git repository's visibility.
2. Prepare the application with the supported Sites build/source workflow. Create and persist Site identity once; reuse it for later versions.
3. Declare the D1 binding in `.openai/hosting.json`, preserve existing fields, and leave unused storage bindings null. Do not put secret values in the manifest.
4. Generate and inspect schema migrations using the selected starter. Keep runtime data out of migrations. Validate both local and hosted migration behavior.
5. Save a deployable version, deploy for review, and verify the supported audience and runtime configuration.
6. When public deployment is requested, use the supported public audience controls. Do not confuse a private preview link with a public game. Never change repository visibility to publish the Site.
7. Open the deployed URL as a signed-out external visitor and exercise a full multiplayer match from separate devices/networks.
8. Record the URL, saved/deployed version, tests performed, hosting limits, and any incomplete checks. A successful tool deployment or homepage load alone does not satisfy game acceptance.

This documentation revision does not create, publish, or change the audience of a Site.

## 6. Local development and secrets

Use the current supported Sites starter and local D1 tooling. Document actual install/dev/migration/test/build commands after setup; do not invent working commands before implementation.

Use environment variables for server-only secrets when needed and commit a safe `.env.example` containing names and placeholders only. Exclude real environment files, dependencies, build output, credentials, and local database files from Git. Do not expose private state in preview logs or browser bundles.

## 7. If Sites cannot satisfy a required gate

Explain the exact observed failure and the smallest remedy before changing architecture. First check whether a supported Sites route/storage/session configuration fixes it. Do not infer that all Cloudflare features can be provisioned through Sites.

If public access, durable state, secure guest sessions, or atomic authoritative updates cannot be made to work on this account/runtime, the Sites-only publication goal is blocked. Present a separately verified free alternative for approval; do not automatically adopt a paid backend or claim the original goal has been met.

## Room invitations

Keep room links in the form `/?room=CODE`, built from the current site origin, with a visible room code as fallback. Links prefill the code; visitors enter a name and join the lobby. They do not grant Sites viewer access or another player's private seat. For public play, publish the complete Worker and D1 application and enable the intended visitor audience. Verify a copied link on the actual published origin in a signed-out external browser, then create, join, reconnect, and finish a match with the local server offline. Public invite functionality is not verified by the local build.
