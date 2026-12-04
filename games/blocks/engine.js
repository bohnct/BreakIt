// Rules, solver and level generator for the car game ("Kelsey Blocked Me In Again!").
//
// An n x n car park. Every vehicle only drives along its own length: horizontal ones left and
// right, vertical ones up and down. Your car (vehicle 0, always a horizontal car) sits on the
// exit row; slide the others out of the way and drive it out through the gap in the right wall.
// One move is one vehicle driving any distance.
//
// Vehicles: { kind, len, h (horizontal?), at (its fixed row if horizontal, else column) }.
// A state is one number per vehicle: its column if horizontal, else its row.
//
// Levels are made by scattering vehicles at random, then walking every arrangement those
// vehicles can reach (moves are reversible, so this is one connected set). A breadth-first search
// backwards from the arrangements where your car is out gives every arrangement's fewest moves.
// The level starts from an arrangement with the wanted number of moves.

export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const KINDS = { car: 2, truck: 3, bus: 4 };
// Fewest moves wanted per difficulty: [min, max]. Hard used to take the furthest arrangement
// found (often 25+ moves), which felt like shuffling at random; it now stops at 20.
export const TARGET = { easy: [3, 6], medium: [7, 12], hard: [13, 20] };
// Share of squares covered by vehicles, by car park size: [min, max]. Car parks used to be
// 76-86% full (about 14 vehicles on 6×6), so packed that almost nothing could move and random
// shuffling won faster than thinking. Fewer vehicles (about 10-11 on 6×6) make the chain of who
// blocks whom easy to follow. Bigger car parks keep the old fill: emptier ones have too many
// arrangements to check on a phone.
const FILL = { 6: [0.65, 0.75], 7: [0.76, 0.86], 8: [0.76, 0.86] };
const MAX_STATES = 100000;

export const exitRow = n => Math.floor(n / 2) - 1;
const rand = k => Math.floor(Math.random() * k);

export function occupancy(level, state) {
  const { n, vehicles } = level;
  const occ = new Int8Array(n * n).fill(-1);
  vehicles.forEach((v, i) => {
    for (let k = 0; k < v.len; k++) {
      const x = v.h ? state[i] + k : v.at, y = v.h ? v.at : state[i] + k;
      occ[y * n + x] = i;
    }
  });
  return occ;
}

// How far vehicle i can drive each way: [lowest position, highest position].
export function range(level, state, i, occ = occupancy(level, state)) {
  const { n } = level, v = level.vehicles[i];
  const free = p => (v.h ? occ[v.at * n + p] : occ[p * n + v.at]) === -1;
  let lo = state[i], hi = state[i];
  while (lo > 0 && free(lo - 1)) lo--;
  while (hi + v.len < n && free(hi + v.len)) hi++;
  return [lo, hi];
}

export const solved = (level, state) => state[0] === level.n - 2;

function neighbours(level, state, out) {
  const occ = occupancy(level, state);
  for (let i = 0; i < state.length; i++) {
    const [lo, hi] = range(level, state, i, occ);
    for (let p = lo; p <= hi; p++) {
      if (p === state[i]) continue;
      const s = state.slice();
      s[i] = p;
      out(s);
    }
  }
}

const key = s => String.fromCharCode(...s);

// Every arrangement reachable from `start`, with its fewest moves to get your car out
// (Infinity if it can't). Returns null if there are too many arrangements to check.
export function explore(level, start) {
  const states = [start], index = new Map([[key(start), 0]]);
  for (let q = 0; q < states.length; q++) {
    neighbours(level, states[q], s => {
      const k = key(s);
      if (index.has(k)) return;
      index.set(k, states.length);
      states.push(s);
    });
    if (states.length > MAX_STATES) return null;
  }
  const dist = new Array(states.length).fill(Infinity);
  const queue = [];
  states.forEach((s, i) => { if (solved(level, s)) { dist[i] = 0; queue.push(i); } });
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    neighbours(level, states[i], s => {
      const j = index.get(key(s));
      if (dist[j] === Infinity) { dist[j] = dist[i] + 1; queue.push(j); }
    });
  }
  return { states, dist, index };
}

// Fewest moves from this arrangement (Infinity if stuck).
export function solve(level, state) {
  const r = explore(level, state);
  return r ? r.dist[0] : Infinity;
}

// For the "best from here" count: every arrangement reachable from the start, as
// [key, fewest moves left] pairs (built in the worker, since it can take half a second).
// Null if the car park has too many arrangements to check.
export function bestTable(level) {
  const r = explore(level, level.start);
  return r ? r.states.map((s, i) => [key(s), r.dist[i]]) : null;
}
export const stateKey = key;

// Scatter vehicles at random. Nothing horizontal may share the exit row, or your car could never
// get out past it.
function scatter(n) {
  const ex = exitRow(n);
  const vehicles = [{ kind: 'car', len: 2, h: true, at: ex }];
  const state = [rand(n - 3)];
  const level = { n, vehicles };
  const [f0, f1] = FILL[n] ?? FILL[6];
  const want = (f0 + Math.random() * (f1 - f0)) * n * n;
  let occ = occupancy(level, state), cells = 2;
  for (let tries = 0; tries < 2000 && cells < want; tries++) {
    const r = Math.random();
    const kind = r < 0.62 ? 'car' : r < 0.9 || n < 7 ? 'truck' : 'bus';
    const len = KINDS[kind], h = Math.random() < 0.5;
    const at = rand(n), pos = rand(n - len + 1);
    if (h && at === ex) continue;
    let ok = true;
    for (let k = 0; k < len && ok; k++) ok = occ[(h ? at : pos + k) * n + (h ? pos + k : at)] === -1;
    if (!ok) continue;
    vehicles.push({ kind, len, h, at });
    state.push(pos);
    cells += len;
    occ = occupancy(level, state);
  }
  return { level, state };
}

// opts: { n, difficulty }. Searches for up to `budget` ms and keeps the best level found.
// Returns { n, vehicles, start, best, difficulty }.
export function generateLevel(opts, budget = 2500) {
  const { n } = opts;
  const [lo, hi] = TARGET[opts.difficulty] ?? TARGET.medium;
  const until = Date.now() + budget;
  let found = null;
  for (let round = 0; ; round++) {
    const { level, state } = scatter(n);
    const r = explore(level, state);
    if (r) {
      // Pick a move count within the range at random (each count equally likely, though short
      // ones are far more common), then an arrangement with that count.
      const byDist = [];
      r.dist.forEach((d, i) => { if (d !== Infinity) (byDist[d] = byDist[d] || []).push(i); });
      let pick = -1;
      const ok = byDist.map((s, d) => (s && d >= lo && d <= hi ? d : -1)).filter(d => d >= 0);
      if (ok.length) { const s = byDist[ok[rand(ok.length)]]; pick = s[rand(s.length)]; }
      else if (byDist.length) pick = byDist[Math.min(hi, byDist.length - 1)]?.[0] ?? byDist[byDist.length - 1][0];
      const d = pick < 0 ? -1 : r.dist[pick];
      const off = x => (x < lo ? lo - x : x > hi ? x - hi : 0);
      if (pick >= 0 && (!found || off(d) < off(found.best))) {
        found = { n, vehicles: level.vehicles, start: r.states[pick], best: d, difficulty: opts.difficulty };
      }
      if (found && off(found.best) === 0) return found;
    }
    if (Date.now() > until && found && found.best >= Math.min(lo, 4)) return found;
    if (Date.now() > until + budget * 4 && found) return found;
  }
}
