# DEAD DROP — Authoritative Rules

Revision: October 30, 2026 — investigation-only capture preparation (rulesVersion=3). Implements the latest approved revised-prototype recommendation in the project chat. Supersedes the October 29 rules. The design is ready for human testing, not claimed balanced.

## Quick start

The Ghost is a fugitive, not a supernatural character. Join with 2–8 human players. Press Ready; the host starts when everyone is connected and ready. Each round, read your private clue, talk or lie in room chat, and secretly choose a destination and one action. Stay or move one edge. Everyone resolves together.

Investigate to prepare a capture and get a stronger clue, or Set Trap to predict where the Ghost will move. Capture requires preparation and spends it, even on a miss. A capture at the Ghost's district wins. Successful capturers in the same resolution share victory. After six unsuccessful rounds the Ghost escapes; nobody wins.

No rules acknowledgment checkbox, help-button gate, voluntary Wait, Heat, sabotage, equipment, points, contracts, or hidden behavior catalog. Inline guidance teaches the rules. No bots replace human players.

## Map and setup

The map is a numbered undirected ring. Neighboring numbers connect, and the last connects to 1. Printed numbers break Ghost movement ties. Any number of players can share a district; occupying the Ghost's district never detects or captures it automatically.

- 2–4 players: six districts — The Docks, Old Town, The Market, Industrial Ward, The Underground, The Cathedral.
- 5–8 players: twelve districts — the same first six, followed by Central Station, The Gardens, Riverside, The Theatre, The Heights, City Hall.
- Map size is fixed when the match starts, using the roster size. The twelve-district ring connects Cathedral to Central Station, then through the remaining districts to City Hall and back to Docks.
- The server independently shuffles players and the map's districts and assigns distinct starts. It chooses the Ghost's start uniformly and independently, so overlap is possible.
- Each player starts unprepared, without a trap, and gets exactly one opening clue in round one.
- Each fresh game gets a fresh random seed and private state. Reconnecting never rerolls anything. Random setups/clues and deterministic paths can legitimately repeat by chance.

## Rounds and timing

Six rounds maximum. Each has a single **Choose your move** window of up to 75 seconds, including reading, discussion, drafting and locking. Every player gets one opening clue at its start. There is no separate Intelligence phase or mandatory reading delay. Close early when all players lock.

A continuing match shows **What happened** for six seconds before the next round. Terminal results appear immediately. Chat stays open in the lobby, throughout play, and at results.

Time is authoritative on the server. A request committed at or after the deadline is late. Save and edit a draft, then optionally lock it; locking is final. At timeout use the latest acknowledged valid draft, even unlocked. Without one, the player stays and takes no action. No action is a timeout fallback, not a selectable action. Invalid edits do not replace accepted drafts. Other players can see lock status, not secret choices.

On an authorized request, recover at most one overdue phase, giving the next phase its full window from recovery. Do not advance through several unobserved rounds. Idle lobbies/matches expire after 30 minutes; results after 15. Expired rooms cannot revive and abandonment is not escape.

## Actions and preparation

Movement is independent of action. Every submitted destination must be the current district or a neighbor.

| Action | Effect |
|---|---|
| Investigate | If no capture ends the match, get a two-district clue about this round's Ghost location before movement. Become ready to capture in a later round. Investigation works from any district. |
| Set Trap | If no capture ends the match, place one private trap in your destination. Replace your previous active trap. |
| Capture | Requires that you were ready when submitting the choice. Spend readiness at resolution and attempt capture at your destination against the same frozen Ghost location as all other captures. |

Readiness is private, has capacity one, does not expire, and does not stack. Only Investigate grants readiness. A miss consumes it: investigate again to prepare another attempt. A timeout consumes no readiness. Investigation this resolution cannot authorize a capture that was not ready when submitted. A player can already be ready while maintaining a trap.

## Traps

Traps are surveillance alarms: they report entry without restraining the fugitive or preparing a capture. Placement does not require a prior investigation of the district. Each player can maintain one private active trap. Placing/replacing one costs an action. No ammunition inventory exists; after triggering/expiry, placing a fresh trap costs another action.

A new trap is armed before that round's Ghost movement and lasts for the next two Ghost movements. It triggers only when the Ghost enters its district, not when placed on a Ghost already there. On each nonterminal Ghost movement:

1. Move the Ghost once.
2. Every trap at its destination triggers, including overlapping traps owned by different players.
3. Privately give each owner an exact arrival report, leaving their capture readiness unchanged, then remove the triggered trap.
4. For remaining traps, count down that movement; expire a trap after its second missed movement.

Reports are true after movement at the end of the stamped round, and describe the Ghost's location for the upcoming round before it moves again. They do not guarantee it stays there in later rounds. Owners must already be prepared through Investigate, reach the district and select Capture. Unprepared owners must investigate before a later capture attempt. Other players may capture independently if prepared. Reports, trap locations, remaining lifetimes and readiness are never broadcast.

No Ghost movement occurs after capture or round-six escape, so no trap triggers then. A last-round trap has no future movement to catch; the interface must warn about this. Expiry/replacement are privately understandable. Rival players cannot detect, remove or sabotage traps.

## Clues and visibility

Clues are truthful at their printed round and observation step. Chat is an unverified player claim and may be a lie. Keep those visually and verbally distinct.

- **Opening clue:** uniformly sample half the map's districts excluding the Ghost (3 of 6, or 6 of 12). The clue rules those districts out before actions in its round.
- **Investigation:** a pair containing the actual Ghost and one uniformly sampled alternative not excluded by that player's opening clue. Names appear in printed map order, never truth-first. Refers to the same pre-movement location as that round's opening clue.
- **Trap report:** the exact arrival district after the stamped round's Ghost movement.

Persist one opening clue and at most one investigation per player/round, and one report per triggered trap. Retries never reroll or duplicate evidence. Different players' clues may overlap. Retain old evidence as historical facts, never label them current facts or inferred certainty.

Public: names, host, connection/readiness-to-start status, current player positions, phase/deadline, locks, revealed actions, misses, chat, events and terminal outcome. Private: notebook, draft/lock details, capture readiness, active trap and private trap updates. Server-secret during play: Ghost location/path, random state, credentials, other players' private data. Expose only allowlisted player views. At results reveal Ghost path, but never others' notebooks, trap reports or preparation state.

## Exact resolution order

1. Freeze all accepted choices, readiness and Ghost location; fill absent choices with stay/no action.
2. Move all players simultaneously. Publicly reveal all movement and action types, including taking no action.
3. Spend preparation for all Capture actions. Evaluate every Capture against the same frozen Ghost district.
4. On success, all successful capturers share victory and the match ends immediately. No investigations, new traps or Ghost movement occur.
5. Otherwise announce misses, issue investigations and grant their readiness, then place/replace chosen traps.
6. After round six, reveal the Ghost/path and end with escape and no winner; do not move or activate traps.
7. Otherwise move the Ghost, trigger/age traps as above, and show the six-second explanation.
8. Start the next round with its opening clues, empty choices and a fresh 75-second window. Carry forward readiness and surviving traps.

## Ghost movement

One public rule: after unsuccessful nonterminal resolution, move exactly one edge to the neighboring district with fewer players after their movement. Ties choose the lower printed district number. Count disconnected roster players too. Never stay, jump or reroll a tie. Actions/traps do not affect the count. No hidden pattern or Heat.

## Lobby, membership and recovery

New seats only in the lobby. Names are distinct after trimming/case folding, with 1–24 visible characters. A roster change clears everyone's ready status. Host start requires 2–8 connected, ready members, without a rules checkbox.

Disconnecting never removes a player from an active match. Retain acknowledged choices, notebook, trap and capture readiness. Same-browser sessions reclaim the same seat after reload/restart; a name or room code alone never grants private access. Multiple tabs share one seat and draft revisions; stale edits cannot overwrite newer edits or locks. Active leave marks disconnected but retains the seat. Lobby leave removes the seat and clears readiness. Transfer absent-host controls to earliest-joined connected player; rounds never need a host.

Chat is plain text, 1–300 visible characters, at most five messages/ten seconds/member. All client commands require authorization, validation, phase checks and idempotency. Bound public logs/chat to 100 entries each. A new match creates a fresh lobby; each participant joins and readies again. No private state carries over.

## Balance and acceptance

Target roughly five to eight minutes, shorter with early locks/capture. Larger maps remove guaranteed whole-board coverage by eight players but do not prove balance. Human 2-, 3–4- and 8-player games must test investigation versus guessing, trap utility, pacing, sharing, accessibility and enjoyment. Hosted compatibility, public deployment and human acceptance remain separate gates.
