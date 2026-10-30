# DEAD DROP

**Find the fugitive. Decide who to trust. Make the capture.**

DEAD DROP is a browser-based deduction game for **2–8 players**. Players follow private clues through a city at night, predict the Ghost’s next move, and compete to capture it within six rounds. Players can share evidence, coordinate an interception, or mislead a rival in public chat.

## How to play

1. Create a room, invite friends, and get ready.
2. Each round, read your private clue. Stay or move to a connected district, then secretly choose an action:
   - **Investigate:** get a two-district clue and prepare a capture.
   - **Set Trap:** watch a district for two Ghost moves. A trigger reveals its exact arrival location, without preparing a capture.
   - **Capture:** spend preparation earned through Investigate to catch the Ghost at your destination.
3. Everyone’s choices resolve together. If nobody captures, the Ghost moves toward fewer players; ties use the lower district number.

Successful capturers in the same round share victory. If the Ghost escapes after round six, nobody wins. Rounds last up to 75 seconds and close early when everyone locks their choices.

## What makes it different

**The evidence is reliable; the people are not.** Clues are truthful and stamped with their observation round, while players can lie about what they know. The Ghost’s movement rule is public, so old evidence remains useful: players can predict its route and influence it through their own positions. Preparation and private traps make a capture something to plan for, rather than repeat without consequence.

The city expands from six districts for 2–4 players to twelve for 5–8. Each new match randomizes the setup and clues; reconnecting preserves the existing game.

## Built for the judging criteria

| Criterion | Implemented evidence |
|---|---|
| **Execution** | Real networked rooms, server-authoritative actions, durable local D1 storage, private player views, simultaneous resolution, and same-browser recovery. |
| **Creativity** | A predictable fugitive whose route responds to player positions, combined with private evidence, traps, and competitive information sharing. |
| **Usefulness / Value** | A short social game with in-game chat, no player elimination, and shared wins for simultaneous captures. |
| **Polish & Thoughtfulness** | An illustrated noir city, private paper notebook, responsive layout, contextual instructions, reduced-motion support, and ambient music with mute and volume controls. |

## Try it locally

See [setup and run instructions](app/README.md). The application uses TypeScript, React/Vinext, request-scoped Worker routes, and D1. No AI API or external game backend is required.

**Verified locally:** 22 rules tests, complete two- and eight-session HTTP matches, room isolation and concurrency checks, and recovery across a server restart. Browser checks cover both map sizes and the capture flow. See [verification notes](docs/VERIFICATION.md).

**Still to validate:** human balance and unassisted-learning tests, broader accessibility review, and public hosting/external-network acceptance. The prototype runs locally; no public deployment is claimed.

[Game rules](docs/GAME_RULES.md) · [Technical design](docs/TECHNICAL_DESIGN.md) · [Deployment plan](docs/DEPLOYMENT.md)
