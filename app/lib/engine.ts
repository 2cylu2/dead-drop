export const DISTRICTS = [
  'The Docks', 'Old Town', 'The Market', 'Industrial Ward', 'The Underground', 'The Cathedral',
  'Central Station', 'The Gardens', 'Riverside', 'The Theatre', 'The Heights', 'City Hall',
];
export const neighbors = (district: number, size = 6) => [(district + size - 1) % size, (district + 1) % size];
export const mapSize = (players: number) => players <= 4 ? 6 : 12;
export type Action = 'Investigate' | 'Set Trap' | 'Capture';
export type Choice = { destination: number; action: Action | 'None'; revision: number; locked: boolean };
export type Clue = { round: number; type: 'Opening' | 'Investigation' | 'Trap'; districts: number[] };
export type Trap = { district: number; remaining: number; placedRound: number };
export type Player = {
  id: string; session: string; name: string; seen: number; ready: boolean; position: number;
  clues: Clue[]; choice: Choice | null; chatTimes: number[]; prepared: boolean; trap: Trap | null;
  trapUpdates: { round: number; text: string }[];
};
export type Room = {
  rulesVersion: number; code: string; match: string; version: number; phase: string; phaseId: number;
  round: number; size: number; deadline: number | null; activity: number; host: string; players: Player[];
  ghost: number; path: number[]; seed: number; events: { round: number; text: string }[];
  chat: { name: string; text: string; time: number }[]; winners: string[]; requests: Record<string, string>;
};
export class RuleError extends Error {}
export function demand(ok: unknown, message: string): asserts ok { if (!ok) throw new RuleError(message); }
function random(room: Room, n: number) {
  let x = room.seed | 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  room.seed = x >>> 0;
  return Math.floor((room.seed / 4294967296) * n);
}
function shuffle(room: Room, values: number[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = random(room, i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
function log(room: Room, text: string) {
  room.events.push({ round: room.round, text });
  room.events = room.events.slice(-100);
}
function trapUpdate(room: Room, player: Player, text: string) {
  player.trapUpdates.push({ round: room.round, text });
  player.trapUpdates = player.trapUpdates.slice(-20);
}
function clue(room: Room, player: Player, type: 'Opening' | 'Investigation') {
  if (player.clues.some(c => c.round === room.round && c.type === type)) return;
  const districts = Array.from({ length: room.size }, (_, i) => i);
  let pair: number[];
  if (type === 'Opening') {
    pair = shuffle(room, districts.filter(d => d !== room.ghost)).slice(0, room.size / 2);
  } else {
    const excluded = player.clues.find(c => c.round === room.round && c.type === 'Opening')!.districts;
    const alternatives = districts.filter(d => d !== room.ghost && !excluded.includes(d));
    pair = [room.ghost, alternatives[random(room, alternatives.length)]];
  }
  player.clues.push({ round: room.round, type, districts: pair.sort((a, b) => a - b) });
}
export function beginRound(room: Room, now: number) {
  room.phase = 'Planning'; room.phaseId++; room.deadline = now + 75000;
  room.players.forEach(p => { p.choice = null; clue(room, p, 'Opening'); });
  log(room, `Round ${room.round} is open. Read your clue, talk it over, then choose your move.`);
}
export function start(room: Room, now: number) {
  demand(room.phase === 'Lobby', 'This hunt has already started.');
  demand(room.players.length >= 2 && room.players.length <= 8, 'You need 2–8 hunters to start.');
  demand(room.players.every(p => p.ready && now - p.seen < 30000), 'Wait until every hunter is connected and ready.');
  room.size = mapSize(room.players.length);
  const order = shuffle(room, room.players.map((_, i) => i));
  const districts = shuffle(room, Array.from({ length: room.size }, (_, i) => i));
  order.forEach((i, j) => room.players[i].position = districts[j]);
  room.ghost = random(room, room.size); room.path = [room.ghost]; room.round = 1;
  beginRound(room, now);
}
export function ghostDestination(room: Room) {
  return neighbors(room.ghost, room.size).sort((a, b) =>
    room.players.filter(p => p.position === a).length - room.players.filter(p => p.position === b).length || a - b,
  )[0];
}
function moveGhost(room: Room) {
  room.ghost = ghostDestination(room);
  room.path.push(room.ghost);
  for (const player of room.players) {
    if (!player.trap) continue;
    if (player.trap.district === room.ghost) {
      player.clues.push({ round: room.round, type: 'Trap', districts: [room.ghost] });
      player.prepared = true;
      trapUpdate(room, player, `Your trap caught the Ghost arriving at ${DISTRICTS[room.ghost]}. You're ready to capture next round.`);
      player.trap = null;
    } else {
      player.trap.remaining--;
      if (player.trap.remaining === 0) {
        trapUpdate(room, player, `Your trap at ${DISTRICTS[player.trap.district]} expired without a sighting. You can set a new one.`);
        player.trap = null;
      }
    }
  }
}
export function resolve(room: Room, now: number) {
  demand(room.phase === 'Planning', 'These moves have already been revealed.');
  for (const player of room.players) {
    player.choice ??= { destination: player.position, action: 'None', revision: 0, locked: false };
    player.position = player.choice.destination;
    const action = player.choice.action === 'None' ? 'No action' : player.choice.action;
    log(room, `${player.name} → ${DISTRICTS[player.position]} · ${action}`);
    if (player.choice.action === 'Capture') {
      demand(player.prepared, 'Investigate or trigger a trap before trying a capture.');
      player.prepared = false;
    }
  }
  room.winners = room.players.filter(p => p.choice!.action === 'Capture' && p.position === room.ghost).map(p => p.id);
  room.phaseId++;
  if (room.winners.length) {
    room.phase = 'Captured'; room.deadline = null;
    log(room, `${room.players.filter(p => room.winners.includes(p.id)).map(p => p.name).join(' & ')} caught the Ghost at ${DISTRICTS[room.ghost]}.`);
    return;
  }
  for (const player of room.players) {
    if (player.choice!.action === 'Capture') log(room, `${player.name} missed at ${DISTRICTS[player.position]}. Another attempt needs fresh preparation.`);
    if (player.choice!.action === 'Investigate') {
      clue(room, player, 'Investigation'); player.prepared = true;
    }
    if (player.choice!.action === 'Set Trap') {
      if (player.trap) trapUpdate(room, player, `You replaced your trap at ${DISTRICTS[player.trap.district]}.`);
      player.trap = { district: player.position, remaining: 2, placedRound: room.round };
      trapUpdate(room, player, `Trap set at ${DISTRICTS[player.position]}. It watches the next two Ghost moves.`);
    }
  }
  if (room.round === 6) {
    room.phase = 'Escaped'; room.deadline = null;
    log(room, `The Ghost escaped from ${DISTRICTS[room.ghost]}. No hunter wins this time.`);
    return;
  }
  moveGhost(room); room.phase = 'Resolution'; room.deadline = now + 6000;
  log(room, 'The Ghost moved to a neighboring district with fewer hunters. A tie goes to the lower district number. Check your notebook for any trap sighting.');
}
export function advance(room: Room, now: number) {
  if (room.deadline === null || now < room.deadline) return false;
  if (room.phase === 'Planning') resolve(room, now);
  else if (room.phase === 'Resolution') { room.round++; beginRound(room, now); }
  else return false;
  return true;
}
export function choose(room: Room, player: Player, input: { destination: number; action: string; revision: number }, lock: boolean, now: number) {
  demand(room.phase === 'Planning' && now < room.deadline!, 'That round has closed. Check the latest moves before choosing again.');
  demand(!player.choice?.locked, 'Your move is locked for this round.');
  demand(input.revision === (player.choice?.revision ?? 0), 'Your choice changed in another tab. We’ll load the saved version before you edit it.');
  demand(Number.isInteger(input.destination) && (input.destination === player.position || neighbors(player.position, room.size).includes(input.destination)), 'Stay here or choose a connected district. You can move one step per round.');
  demand(['Investigate', 'Set Trap', 'Capture'].includes(input.action), 'Choose Investigate, Set Trap, or Capture.');
  if (input.action === 'Capture') demand(player.prepared, 'You’re not ready to capture yet. Investigate or trigger a trap first.');
  player.choice = { destination: input.destination, action: input.action as Action, revision: (player.choice?.revision ?? 0) + 1, locked: lock };
  if (room.players.every(p => p.choice?.locked)) resolve(room, now);
}
export const terminal = (room: Room) => ['Captured', 'Escaped'].includes(room.phase);
export function view(room: Room, player: Player, now: number) {
  return {
    rulesVersion: room.rulesVersion, code: room.code, match: room.match, version: room.version,
    phase: room.phase, phaseId: room.phaseId, round: room.round, size: room.size, deadline: room.deadline,
    serverTime: now, host: room.host, you: player.id,
    players: room.players.map(p => ({ id: p.id, name: p.name, ready: p.ready, connected: now - p.seen < 30000, position: p.position, locked: !!p.choice?.locked })),
    notebook: player.clues, choice: player.choice, prepared: player.prepared, trap: player.trap, trapUpdates: player.trapUpdates,
    events: room.events, chat: room.chat, winners: room.winners,
    ...(terminal(room) ? { ghost: room.ghost, path: room.path } : {}),
  };
}
export type GameView = ReturnType<typeof view>;
