# DEAD DROP — Authoritative MVP Rules

This document replaces the earlier expanded rules. The user requested a simpler MVP on October 29, 2026. Deferred mechanics are not part of the current game. Do not infer rules from their previous concepts.

## 1. Quick start

1. Join a room with 2–8 human players. Read the help panel and mark yourself ready.
2. Each round, read your private clue. You may share it, keep it secret, or bluff in public chat.
3. Secretly choose a destination: stay or move one edge. Then choose Investigate, Capture, or Wait.
4. Lock your choice before the timer ends. Everyone moves and resolves together.
5. Capture wins if the Ghost is at your destination. Simultaneous successful capturers share victory.
6. If nobody captures, investigations grant stronger clues, then the Ghost moves to a neighboring district with fewer hunters. Use the printed district order to break ties.
7. After six unsuccessful rounds, the Ghost escapes and nobody wins.

There are no credits, equipment, auctions, contracts, points, traps, Heat, Tail, or Sabotage. Failed captures do not eliminate players. The computer controls the fugitive, never a substitute human hunter.

## 2. Map

The fixed undirected map is a six-district ring. The printed order is also the Ghost's movement tiebreaker:

| Order | District | Neighbors |
|---|---|---|
| 1 | The Docks | Old Town, The Cathedral |
| 2 | Old Town | The Docks, The Market |
| 3 | The Market | Old Town, Industrial Ward |
| 4 | Industrial Ward | The Market, The Underground |
| 5 | The Underground | Industrial Ward, The Cathedral |
| 6 | The Cathedral | The Underground, The Docks |

A hunter may stay or move to one neighbor every round, regardless of their action. There are no restricted routes. Any number of hunters may share a district. Hunters do not block movement or automatically detect the Ghost by occupying its district.

## 3. Lobby and setup

- A room has 2–8 human hunters. New players may join only in the lobby.
- Every roster member must be connected, have acknowledged the rules panel, and be ready before the host may start. A roster change clears everyone's readiness.
- The server shuffles hunters and the six districts independently, then assigns hunters cyclically through the shuffled districts. With seven or eight hunters, some share a start.
- The server chooses the Ghost's starting district uniformly from all six districts, independently of hunters. A hunter may unknowingly start with the Ghost.
- Each hunter receives exactly one opening clue at the start of round-one Intelligence, not an additional setup clue.
- The Ghost's movement rule is public and identical in every match. Its location is secret.
- Starting hunter positions are public. The roster is fixed for that match; reconnecting returns an existing player to their seat.

## 4. Round phases

There are at most six rounds, with three visible phases:

| Phase | Duration | What happens |
|---|---|---|
| Intelligence | 30 seconds | Each hunter receives one private clue; discuss the evidence. |
| Planning | Up to 45 seconds | Choose movement and one action secretly; explicitly lock when ready. |
| Resolution | Six-second explanation when continuing | Reveal choices, resolve actions, and explain the Ghost's movement rule before the next round. |

Chat stays open throughout the match. Intelligence always lasts its full window. Planning closes when everyone locks or its deadline is reached. Resolution starts immediately after Planning closes; computation does not wait for players to click a reveal button.

At a terminal result, show results immediately and keep the final resolution log readable. There is no next-round countdown.

Deadlines use server time. Open clients normally receive changes within one polling interval plus network time. If every browser closes, nobody takes turns in their absence: an elapsed phase resolves on the next authorized request. Its choices still close at the original deadline, and the next phase gets a fresh full window. The game does not skip through several unobserved rounds. A room inactive for 30 minutes is abandoned, not scored as a completed match.

## 5. Planning and actions

A choice consists of one legal destination and one action. There are no player targets or optional item fields.

| Action | Effect |
|---|---|
| Investigate | If no capture ends the match, receive one additional private clue about the Ghost's location in this round, before its movement. This is not a local scan; your district does not restrict it. |
| Capture | Attempt capture in your destination after all hunters move. Succeeds exactly when that district contains the Ghost. A miss has no extra penalty and does not prevent later attempts. |
| Wait | Take no action after moving. Available voluntarily and as a timeout default. |

Movement and actions remain hidden until resolution. A player may save and edit a draft during Planning, then explicitly lock it. A lock is final. Public submission status may show who has locked, but not their choice.

Only acknowledged server drafts count. At deadline, use the last valid acknowledged draft even if it was not locked. If none exists, stay in the current district and Wait. An invalid draft is rejected with a reason; it does not overwrite a previous valid draft. A request committed at or after the authoritative deadline is late, even if it was sent earlier.

## 6. Clues

System clues are always true at the round and observation step printed on the clue. Player chat is unverified and may contain lies. Never present a player's message as authenticated evidence.

The MVP has exactly two clue templates:

- **Intelligence:** "In round R, before actions, the Ghost was not in A or B." A and B are two distinct districts other than the actual Ghost district, sampled uniformly from eligible pairs. Four districts remain possible from this clue alone.
- **Investigate:** "In round R, before the Ghost moved, it was in A or B." This pair contains the actual Ghost district and one other district. Choose the other district uniformly from the three alternatives not excluded by this hunter's Intelligence clue for this round. This narrows that round's four possibilities to two before considering older evidence.

Display district names within a clue in printed map order; their ordering must not identify the actual district. The Ghost stays in one location throughout Intelligence, Planning, and action resolution, so both clues refer to the same location within a round.

Generate at most one clue of each type per hunter per round. Duplicate requests never grant another clue. Different hunters can receive overlapping or identical clues; do not imply that all clues are unique or independent. Use server-side random selection and persist its results.

Keep earlier clues in a private notebook with their round and observation step. They remain historical facts after movement, not assertions about the new location. Because hunter positions and the movement rule are public, players can use old evidence to reason about later positions. The game may offer manual notebook markers, but must not label uncertain deductions as confirmed facts.

## 7. Exact resolution order

1. Close Planning and freeze every accepted choice plus the Ghost's current district.
2. Move all hunters simultaneously to their accepted destinations. Reveal all hunter destinations and action types publicly.
3. Evaluate all Capture actions against the same frozen Ghost district.
4. If any succeed, all successful capturers share victory, reveal the Ghost, and end immediately. Investigations and Ghost Movement do not occur.
5. Otherwise, publicly announce all capture misses and grant each Investigate its private clue.
6. If this was round six, reveal the Ghost and end with escape and no hunter winner. Do not move it again.
7. Otherwise, move the Ghost once using section 8. Announce that it moved, without revealing the destination.
8. Keep the six-second Resolution explanation visible, then begin the next Intelligence phase and grant its clue.

Do not process captures by request arrival order. A hunter who Waits or Investigates cannot share capture victory merely by occupying the correct district. Capture misses prove absence at step 3 only; the Ghost can enter one of those districts afterward.

## 8. Ghost movement

The Ghost always moves exactly one normal edge after a nonterminal round. It cannot stay, jump, or move more than once.

Among its two neighboring districts, select the district containing fewer hunters after this round's hunter movement. If equal, select the neighbor with the lower printed order from section 2. Count every roster hunter, including disconnected hunters who remained in the match. Hunter actions do not affect the count.

Example: the Ghost is in Old Town. Its neighbors are The Docks (1) and The Market (3). With one hunter at The Docks and none at The Market, it moves to The Market. With equal counts, it moves to The Docks.

No hidden personality, Heat threshold, movement deck, or random movement tiebreaker exists. The location is hidden; the rule is not.

## 9. Victory and results

- One successful capturer wins alone.
- Multiple successful capturers in the same resolution share victory equally.
- After six rounds with no capture, the Ghost escapes and nobody wins.
- There are no Bounty Points, rankings, secondary objectives, or credit tiebreakers.
- Reveal the Ghost's actual round-by-round path at results so clues and movement can be checked. Each player keeps their own notebook; other players' private clues are not automatically published.
- An abandoned room has no winner and must be labeled abandoned, not escaped.

## 10. Visibility

| Public to room members | Private to the owner | Server-secret during play |
|---|---|---|
| Names, host, readiness, connection status | Clue notebook | Ghost location and unrevealed path |
| Current hunter positions | Draft and locked choice before reveal | Random state and unissued clues |
| Round, phase, deadline, lock status | Guest session credential | Other members' private data |
| Revealed destinations/actions, capture misses, results | Personal request acknowledgments | Authorization and storage internals |
| Public chat and event log | | |

Only reveal the Ghost through terminal results. Public rules and public hunter positions do not authorize the server to send the hidden location. Knowing a room code permits attempting to join a lobby, not reading another player's notebook or issuing host commands.

## 11. Disconnections and room lifecycle

- Brief disconnects do not forfeit a player. Retain their acknowledged draft/lock; otherwise use the ordinary timeout fallback.
- A disconnected hunter remains on the map, remains eligible for their committed capture, and may reconnect to the same seat. Do not substitute a bot.
- If a host leaves or is marked disconnected, transfer host controls to the earliest-joined connected hunter. Active rounds never require host intervention. If nobody is connected, choose the earliest-joined connected hunter when someone returns.
- A new browser without the original valid session cannot reclaim a seat merely by entering its display name. MVP recovery is same-browser session recovery; cross-device account recovery is deferred.
- Multiple tabs for one session share the same draft/lock. There is still only one choice per seat; acknowledged writes serialize, and no tab may overwrite a lock.
- Explicitly leaving a lobby removes the seat and clears readiness. Leaving an active match disconnects the seat without removing it from the game.
- Idle lobbies and active matches expire after 30 minutes without an authorized member request. Finished results expire after 15 minutes without an authorized member request. Expired rooms cannot be revived.
- Cleanup may happen on later requests; expiry is enforced even before physical deletion.
- A rematch creates a fresh lobby and match identity. Every participant must join and ready again; no private state carries over.

## 12. Communication

Public room chat supports remote players without external voice software. Alliances and promises are non-binding. No private messages or resource transfers exist.

Names are 1–24 visible characters and must be distinct within the room after trimming and case folding. Chat messages contain 1–300 visible characters. Treat both as plain text. Limit chat to five messages per ten seconds per member. Reject invalid content with a useful message rather than silently dropping it.

## 13. Balance status

These are complete MVP rules, not a claim of proven balance. The same rules apply at all supported player counts. Human acceptance must establish that two-player deduction remains enjoyable and eight-player district coverage does not routinely bypass it. Changes after observing those tests require an explicit rule revision, not undocumented engine exceptions.
