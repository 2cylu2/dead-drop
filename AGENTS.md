# Instructions for coding agents

## Read first

Before making substantial changes, read:

1. `README.md`
2. `docs/GAME_DESIGN.md`
3. `docs/GAME_RULES.md`
4. `docs/TECHNICAL_DESIGN.md`
5. `docs/DEPLOYMENT.md`
6. `docs/ACCEPTANCE.md`

`GAME_RULES.md` is the authoritative source for gameplay. If implementation details appear to conflict with it, stop and explain the conflict rather than silently changing the rules.

## Product priorities

In order of importance:

1. Fun, understandable, reliable multiplayer gameplay.
2. Correct and secure server-authoritative game state.
3. Faithful implementation of the approved rules.
4. Responsive, polished, accessible interface.
5. Practical deployment and maintainability.

Do not add mechanics simply because they are easy or flashy. Avoid unnecessary complexity that weakens the central deduction/bluffing loop.

## Required behavior

- Build for 2–8 human players. Do not substitute bots, simulated players, or fake multiplayer for actual networking.
- Support multiple independent game rooms.
- Enforce game rules and resolve actions on the trusted server/runtime, not in client code.
- Never send a player hidden information they are not entitled to see. Hiding data visually is not sufficient.
- Validate all client-submitted destinations, actions, chat, membership operations, and phase transitions.
- Handle simultaneous submissions, duplicate requests, timer expiry, disconnections, and reconnections safely.
- Keep public and private game state explicitly separate.
- Make all important actions and phase changes understandable to players.
- Avoid nonfunctional buttons, placeholder interactions, and misleading UI.
- Do not invent successful tests, deployment results, credentials, or platform capabilities.

## Workflow

- Use the current technical design as the architecture proposal; record any required deviations and unresolved risks before a large implementation. The current simplified scope supersedes the expanded concept; future material gameplay changes still require approval.
- Implement in small, testable milestones.
- Keep dependencies and deployment requirements minimal.
- Add clear setup, environment-variable, and deployment documentation.
- Use environment variables for secrets. Never commit credentials, tokens, or private keys.
- Keep the code portable where practical, especially between local development and the intended deployment platform.

## Changes to the specification

Do not silently simplify, omit, or reinterpret approved mechanics. If a rule is ambiguous, identify the ambiguity and propose a precise interpretation. Prefer documenting a proposed clarification before encoding it. If a decision materially changes gameplay, ask for approval.

When implementation reveals a platform limitation, explain the specific limitation and offer the smallest practical alternative. Do not redesign the game around an unverified assumption.

## Definition of done

A feature is not complete merely because its screen exists. It must work end-to-end, enforce permissions, handle relevant failure cases, and have appropriate tests.

The game is not ready to call complete until:
- 2-player and 8-player games have been exercised.
- Multiple independent rooms work.
- Private information isolation has been tested.
- Simultaneous actions, request-driven deadline recovery, clues, Ghost movement, and single/shared capture and escape outcomes have been tested.
- Reconnection and disconnect behavior have been tested.
- A public deployment has been verified from outside the developer's local machine, if deployment was requested.
