# DEAD DROP — MVP Game Design

## Goal

Deliver a complete live multiplayer game at a public URL that new players can learn without the developer explaining it. Favor a small, understandable deduction game over a large collection of partially working mechanics.

This revision replaces the earlier expanded concept. `GAME_RULES.md` is authoritative for the MVP.

## Experience

Two to eight human bounty hunters search a six-district city for the Ghost. Each round, hunters receive private evidence, discuss or bluff in public chat, and secretly commit movement and an action. The choices resolve together.

Investigate improves your information. Capture risks acting on incomplete information. The Ghost moves after an unsuccessful round using one public rule: move to the adjacent district with fewer hunters, breaking ties using the map's printed district order. Its location is hidden, but its behavior is understandable and predictable from evidence.

The first successful capture resolution ends the match. Every successful capturer in that resolution shares victory. If all six rounds fail, the Ghost escapes and no hunter wins. There is no secondary score to teach or maintain.

## Core decisions

- Which legal destination puts me closest to the Ghost's possible locations?
- Do I investigate for stronger evidence or attempt a capture now?
- Do I trust what another hunter claims?
- Can I predict how the hunters' revealed positions will influence the next Ghost move?
- Should I share a clue to obtain information, knowing a rival may capture first?

Players may cooperate or compete, but agreements are non-binding. Truthful system clues and unverified player claims must look distinct. Nobody is eliminated or loses access to actions after a failed capture.

## Scope decisions

| Decision | Reason |
|---|---|
| Keep movement, investigation, capture, and chat | These directly support deduction and social play. |
| Remove auctions, credits, and equipment from MVP | Removes an economy, inventory management, and a separate timed phase. |
| Remove contracts and Bounty Points | Removes unequal side objectives, undefined scoring, and capture tiebreakers. |
| Remove Tail and concealment | Public hunter positions are easier to understand; Tail would duplicate public information. |
| Remove Sabotage | Avoids denial loops and action-cancellation rules, especially with two players. |
| Remove traps | Avoids duration, ownership, trigger, and scoring interactions. |
| Remove Heat and hidden behavior patterns | One public movement rule makes old clues usable without teaching another resource or secret algorithm. |
| Keep Wait | Provides an explicit safe choice and timeout fallback. |
| Use HTTP polling and persisted deadlines | Supports real simultaneous multiplayer without requiring a permanent process or unverified background scheduler. |

Deferred mechanics are not an automatic backlog. Add one only if observed playtests reveal a problem it addresses, and update the rules first.

## Pacing and onboarding

- At most six rounds; approximately 5–10 minutes for a full match, shorter on capture.
- Intelligence: 30 seconds for clues and discussion.
- Planning: up to 45 seconds; may close early when everyone locks.
- Resolution: a six-second public explanation before the next round.
- No elimination and no turn-by-turn queue of players.

Show a brief rules panel before readiness and keep help available throughout play. Teach movement, the three actions, simultaneous reveal, clue timestamps, Ghost movement, and shared/escape outcomes. Do not put database or transport details in player instructions.

## Interface

Required screens are room creation/joining, lobby, match, and results. The match view needs only the map and public hunter positions, round/phase/deadline, private notebook, destination/action controls, submission status, public chat, and a readable event log.

Use noir styling with charcoal surfaces and amber highlights. Prioritize contrast and legibility. Use text and symbols alongside color. Support mobile, keyboard navigation, labeled controls, and a text alternative to the map. Clearly show failed requests, stale connections, submitted choices, and the reasons a destination/action is unavailable.

Do not show controls for deferred mechanics. Avoid decorative animation until the complete match works.

## Balance risks and required playtests

The simple rules do not establish balance. Eight hunters may cover the six districts and capture rapidly; pooled clues may reveal too much. Two players may have too little social negotiation. Investigate must offer enough useful information to compete with repeated blind captures. The fixed Ghost tiebreaker may concentrate play in some districts.

Test these issues at two, three–four, and eight players before claiming completion. Record round of capture, use of each action, shared-win frequency, match length, confusion, and enjoyment. Compare against blind-capture strategies. If matches consistently bypass deduction or players prefer uninformed guesses, stop for a focused rules revision; do not conceal the problem with more features. No bots may substitute for human acceptance matches.
