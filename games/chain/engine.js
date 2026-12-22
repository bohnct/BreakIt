// Rules and levels for Word Chain.
//
// Get from the start word to the end word one step at a time. Each step is a real word made by
// changing exactly one letter of the word before it, in place (no moving letters about). The
// number of steps is fixed, and it is always the fewest the change can take, so every answer
// is as short as possible and no word repeats.
//
// Words come in three tiers (see words.js): common ones start and end a puzzle, a wider set can
// be a step in the game's own answer, and a wider set again is accepted when typed.
import { WORDS } from './words.js';

export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const LENGTHS = [3, 4, 5];
// Steps from start to end; the blanks to fill are one fewer.
export const STEPS = { easy: 3, medium: 4, hard: 5 };
const ABC = 'abcdefghijklmnopqrstuvwxyz';

const rand = k => Math.floor(Math.random() * k);
const pick = a => a[rand(a.length)];

// Word -> tier (2 common, 1 answer step, 0 typed only), one map per length, read on first use.
const dicts = {};
function dict(n) {
  if (!dicts[n]) {
    dicts[n] = new Map();
    for (const w of (WORDS[n] || '').split(' ')) {
      if (!w) continue;
      const lower = w.toLowerCase();
      dicts[n].set(lower, w === w.toUpperCase() ? 2 : w[0] === w[0].toUpperCase() ? 1 : 0);
    }
  }
  return dicts[n];
}

export const isWord = w => dict(w.length).has(w);

export function oneApart(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d === 1;
}

// The letter position where two words one apart differ, or -1.
export const changedAt = (a, b) => (oneApart(a, b) ? [...a].findIndex((c, i) => c !== b[i]) : -1);

function neighbours(w, minTier) {
  const d = dict(w.length), out = [];
  for (let i = 0; i < w.length; i++) {
    for (const c of ABC) {
      if (c === w[i]) continue;
      const v = w.slice(0, i) + c + w.slice(i + 1);
      if ((d.get(v) ?? -1) >= minTier) out.push(v);
    }
  }
  return out;
}

// Steps from w to every word reachable through words of at least minTier.
function distances(w, minTier, limit = Infinity) {
  const dist = new Map([[w, 0]]), queue = [w];
  for (let k = 0; k < queue.length; k++) {
    const x = queue[k], dx = dist.get(x);
    if (dx >= limit) continue;
    for (const y of neighbours(x, minTier)) if (!dist.has(y)) { dist.set(y, dx + 1); queue.push(y); }
  }
  return dist;
}

// opts: { difficulty, letters }. Returns { start, end, steps, answer: [the words in between] }.
export function newLevel(opts) {
  const n = LENGTHS.includes(opts.letters) ? opts.letters : 4;
  const steps = STEPS[opts.difficulty] ?? STEPS.medium;
  // Plurals and past tenses make dull ends ("pans", "noted"), so start and end on other words.
  const common = [...dict(n)].filter(([w, t]) => t === 2 && !/[^s]s$|ed$/.test(w)).map(([w]) => w);
  for (;;) {
    const start = pick(common);
    const dist = distances(start, 1, steps);
    const ends = common.filter(w => dist.get(w) === steps);
    if (!ends.length) continue;
    const end = pick(ends);
    return { start, end, steps, answer: solve(start, end, steps, []) };
  }
}

// A full answer (the words in between) that keeps the given rows, or null. rows[i] is a word the
// player has put in blank i, or null to leave it open. Open blanks use answer-tier words only.
export function solve(start, end, steps, rows) {
  const toEnd = distances(end, 0, steps);
  const path = [];
  const walk = (prev, i) => {
    if (i === steps - 1) return oneApart(prev, end);
    const left = steps - 1 - i; // steps from this blank to the end
    const options = rows[i] ? [rows[i]] : neighbours(prev, 1).sort(() => Math.random() - 0.5);
    for (const w of options) {
      if (!oneApart(prev, w) || (toEnd.get(w) ?? Infinity) > left) continue;
      path.push(w);
      if (walk(w, i + 1)) return true;
      path.pop();
    }
    return false;
  };
  return walk(start, 0) ? path : null;
}

// Solved when every blank holds a word and each step changes one letter.
export function solved(level, rows) {
  const chain = [level.start, ...rows, level.end];
  return rows.every(w => w && isWord(w)) && chain.every((w, i) => i === 0 || oneApart(chain[i - 1], w));
}

// The next word to reveal as a hint: { i, word }. Keeps as many of the player's good words as
// still lead to the end, and fixes the first blank that is empty or differs from that answer.
export function hint(level, rows) {
  const good = rows.map(w => (w && isWord(w) ? w : null));
  const kept = good.map((w, i) => (w ? i : -1)).filter(i => i >= 0);
  // Try keeping every good word, then all but one, and so on (at most 4 blanks: 16 tries).
  const subsets = [];
  for (let mask = 0; mask < 1 << kept.length; mask++) subsets.push(kept.filter((_, k) => mask >> k & 1));
  subsets.sort((a, b) => b.length - a.length);
  for (const keep of subsets) {
    const answer = solve(level.start, level.end, level.steps, good.map((w, i) => (keep.includes(i) ? w : null)));
    if (!answer) continue;
    const i = answer.findIndex((w, k) => rows[k] !== w);
    return i < 0 ? null : { i, word: answer[i] };
  }
  return null;
}
