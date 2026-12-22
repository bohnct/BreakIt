// Rules and the computer player for Sink the Fleet.
//
// Each side hides a fleet of ships on a square grid. Ships lie straight, across or down, and
// may touch but never overlap. Players take turns firing at a square of the other grid: a miss,
// a hit, or (when every square of a ship is hit) that ship is sunk. Sink the whole fleet to win.
//
// A shot record is an array over the grid: 0 not fired at, 1 miss, 2 hit, 3 hit on a ship that
// is now sunk.

export const SIZES = [8, 10];
export const FLEETS = { 8: [4, 3, 3, 2], 10: [5, 4, 3, 3, 2] };
export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const MISS = 1, HIT = 2, SUNK = 3;

const rand = k => Math.floor(Math.random() * k);
const pick = a => a[rand(a.length)];

// A ship: { len, r, c, down }. Its squares as grid indexes.
export const cells = (s, size) => Array.from({ length: s.len }, (_, k) => (s.r + (s.down ? k : 0)) * size + s.c + (s.down ? 0 : k));

// Inside the grid and not on top of any other ship (skip: the index of the ship being moved).
export function fits(ships, s, size, skip = -1) {
  if (s.r < 0 || s.c < 0 || (s.down ? s.r + s.len : s.c + s.len) > size || (s.down ? s.c : s.r) >= size) return false;
  const taken = new Set(ships.flatMap((o, i) => (i === skip ? [] : cells(o, size))));
  return cells(s, size).every(k => !taken.has(k));
}

export function randomFleet(size) {
  for (;;) {
    const ships = [];
    for (const len of FLEETS[size]) {
      let tries = 0, s;
      do s = { len, r: rand(size), c: rand(size), down: Math.random() < 0.5 };
      while (!fits(ships, s, size) && ++tries < 200);
      if (tries >= 200) break;
      ships.push(s);
    }
    if (ships.length === FLEETS[size].length) return ships;
  }
}

// Fire at square k of a fleet, updating its shot record. Returns { hit, sunk (the ship's squares
// or null), over }.
export function fire(ships, shots, k, size) {
  const ship = ships.find(s => cells(s, size).includes(k));
  if (!ship) { shots[k] = MISS; return { hit: false, sunk: null, over: false }; }
  shots[k] = HIT;
  const sq = cells(ship, size);
  if (!sq.every(i => shots[i] >= HIT)) return { hit: true, sunk: null, over: false };
  sq.forEach(i => { shots[i] = SUNK; });
  return { hit: true, sunk: sq, over: ships.every(s => cells(s, size).every(i => shots[i] === SUNK)) };
}

// Lengths of the ships not yet sunk, given the sunk squares found so far (sunk: list of squares
// lists, one per sunk ship).
export function afloat(size, sunk) {
  const left = [...FLEETS[size]];
  for (const sq of sunk) { const i = left.indexOf(sq.length); if (i >= 0) left.splice(i, 1); }
  return left;
}

// --- The computer ---

const neighbours = (k, size) => {
  const r = Math.floor(k / size), c = k % size, out = [];
  if (r > 0) out.push(k - size);
  if (r < size - 1) out.push(k + size);
  if (c > 0) out.push(k - 1);
  if (c < size - 1) out.push(k + 1);
  return out;
};

// Where the computer fires next. shots: its record of the player's grid; left: lengths afloat.
export function aiShot(difficulty, shots, size, left) {
  const open = shots.map((v, k) => (v ? -1 : k)).filter(k => k >= 0);
  const hits = shots.map((v, k) => (v === HIT ? k : -1)).filter(k => k >= 0);
  if (difficulty === 'easy') {
    // Fires at random, but follows up a hit about half the time.
    const near = hits.flatMap(k => neighbours(k, size)).filter(k => !shots[k]);
    return near.length && Math.random() < 0.5 ? pick(near) : pick(open);
  }
  if (difficulty === 'medium') {
    if (hits.length) {
      // Two hits in a line: keep going along it. Otherwise try round a hit.
      const line = lineEnds(hits, shots, size);
      if (line.length) return pick(line);
      const near = hits.flatMap(k => neighbours(k, size)).filter(k => !shots[k]);
      if (near.length) return pick(near);
    }
    // Hunting: every ship is at least 2 long, so a checkerboard of squares is enough to find it.
    const even = open.filter(k => (Math.floor(k / size) + k % size) % 2 === 0);
    return pick(even.length ? even : open);
  }
  return densest(shots, size, left);
}

// Open squares at either end of a straight run of two or more hits.
function lineEnds(hits, shots, size) {
  const hit = (r, c) => r >= 0 && c >= 0 && r < size && c < size && shots[r * size + c] === HIT;
  const open = (r, c) => r >= 0 && c >= 0 && r < size && c < size && !shots[r * size + c];
  const out = [];
  for (const k of hits) {
    const r = Math.floor(k / size), c = k % size;
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      if (hit(r - dr, c - dc) || !hit(r + dr, c + dc)) continue; // start of a run only
      let n = 1;
      while (hit(r + dr * n, c + dc * n)) n++;
      if (open(r - dr, c - dc)) out.push((r - dr) * size + c - dc);
      if (open(r + dr * n, c + dc * n)) out.push((r + dr * n) * size + c + dc * n);
    }
  }
  return out;
}

// Counts every way each afloat ship could still lie, and fires where the most of them cross.
// Placements over an unsunk hit count far more, so it finishes off what it has found.
function densest(shots, size, left) {
  const score = new Array(size * size).fill(0);
  const hasHits = shots.includes(HIT);
  for (const len of left) {
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) for (const down of [false, true]) {
      if (down ? r + len > size : c + len > size) continue;
      const sq = cells({ len, r, c, down }, size);
      if (sq.some(k => shots[k] === MISS || shots[k] === SUNK)) continue;
      const over = sq.filter(k => shots[k] === HIT).length;
      if (hasHits && !over) continue;
      const w = over ? 20 ** over : 1;
      sq.forEach(k => { if (!shots[k]) score[k] += w; });
    }
  }
  let best = -1, picks = [];
  score.forEach((v, k) => {
    if (shots[k]) return;
    if (v > best) { best = v; picks = [k]; } else if (v === best) picks.push(k);
  });
  // Nothing fits round the hits (ships side by side): try the squares next to them.
  if (best <= 0 && hasHits) {
    const near = shots.flatMap((v, k) => (v === HIT ? neighbours(k, size) : [])).filter(k => !shots[k]);
    if (near.length) return pick(near);
  }
  return pick(picks);
}
