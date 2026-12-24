import { h, header, fmtTime, viewWidth, viewHeight, toast } from '../../js/ui.js';
import { load, save, remove } from '../../js/storage.js';
import * as playtimer from '../../js/playtimer.js';
import { autosave } from '../../js/autosave.js';
import * as race from '../../js/race.js';
import { VIVID } from '../../js/colours.js';
import { SIZES, FLEETS, DIFFICULTIES, MISS, HIT, SUNK, cells, fits, randomFleet, fire, afloat, aiShot } from './engine.js';
import { stats } from './stats.js';

const HOME = '#/game/fleet';
export const SAVE_KEY = 'games.fleet.saved'; // a game against the computer
export const VS_KEY = 'games.fleet.vs';      // a game against a friend
const [, , teal, purple, sky, , blue, green] = VIVID;
const SHIP_COLOURS = [blue, teal, purple, green, sky];
const AI_DELAY = 700;

export const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const getSaved = () => load(SAVE_KEY, null);
export const getSavedVs = () => { const g = load(VS_KEY, null); return g && g.phase !== 'over' ? g : null; };

export function optsFromQuery(query) {
  const n = +query.get('n'), d = query.get('d');
  return { size: SIZES.includes(n) ? n : 10, difficulty: DIFFICULTIES.includes(d) ? d : 'medium' };
}
export const aiHref = o => `${HOME}/play?mode=ai&d=${o.difficulty}&n=${o.size}`;
export const vsHref = o => `${HOME}/play?mode=vs&n=${o.size}`;

function newGame(mode, opts) {
  const n = opts.size * opts.size;
  return {
    mode, opts, phase: 'place', first: true,
    mine: randomFleet(opts.size), theirs: mode === 'ai' ? randomFleet(opts.size) : null,
    atMe: new Array(n).fill(0), atThem: new Array(n).fill(0),
    sunkMe: [], sunkThem: [], shots: 0, hits: 0, acc: 0, won: null, last: null,
  };
}

export function mountBoard(el, query) {
  const cleanups = [];
  let g, key;
  const raced = race.take('fleet', query);
  if (raced) {
    // A friend's challenge: same grid size, they fire first.
    g = { ...newGame('vs', raced.opts), battle: raced.battle, first: false, ready: { me: false, them: false } };
    key = VS_KEY;
  } else if (query.get('resume') === 'vs' && getSavedVs()) {
    g = getSavedVs(); key = VS_KEY;
  } else if (query.get('resume') && getSaved()) {
    g = getSaved(); key = SAVE_KEY;
  } else if (query.get('mode') === 'vs' && race.isMyPick()) {
    const opts = { size: optsFromQuery(query).size };
    g = { ...newGame('vs', opts), battle: Date.now().toString(36), first: true, ready: { me: false, them: false } };
    race.share('fleet', { vs: true, opts, battle: g.battle });
    key = VS_KEY;
  } else {
    if (query.get('mode') === 'vs') toast('Not connected, or it’s your friend’s pick. Playing the computer.', 3500);
    g = newGame('ai', optsFromQuery(query));
    key = SAVE_KEY;
  }
  if (!query.get('resume')) stats.recordStart();
  const vs = g.mode === 'vs', size = g.opts.size;
  // A finished game against a friend stays saved, so its board can still be looked at.
  const keep = () => (g.phase === 'over' && !vs ? remove(key) : save(key, g));
  // Whose turn: worked out from the shots so far, so moves arriving out of order can't confuse
  // it. The first player fires whenever both have fired equally often.
  const theirShots = () => g.atMe.filter(Boolean).length;
  const turn = () => ((g.first ? g.shots <= theirShots() : g.shots < theirShots()) ? 'me' : 'them');
  keep();
  let selected = null, last = Date.now(), aiTimer = 0;

  // --- Screen ---
  const timerEl = h('span', { class: 'timer' }, fmtTime(g.acc / 1000));
  const bar = header(vs ? 'vs Friend' : `vs Computer · ${cap(g.opts.difficulty)}`, HOME);
  bar.querySelector('.bar-right').append(timerEl);
  const limitEl = h('div', { class: 'limit muted' });
  const showLimit = rem => { limitEl.textContent = rem == null ? '' : `Play time left ${fmtTime(rem / 1000)}`; };
  showLimit(playtimer.remainingMs());
  cleanups.push(playtimer.onTick(showLimit));

  const statusEl = h('p', { class: 'fl-status' });
  const grid = cls => {
    const el = h('div', { class: `fl-grid ${cls}`, style: `--n:${size}` },
      Array.from({ length: size * size }, (_, k) => h('span', { class: 'fl-cell', 'data-k': k })));
    return el;
  };
  const theirGrid = grid('fl-theirs'), myGrid = grid('fl-mine');
  // Both sides' ships together above the boards: every ship as a bar, sunk ones hollow.
  const myTracker = h('div', { class: 'fl-tracker' }), theirTracker = h('div', { class: 'fl-tracker' });
  const myLabel = h('p', { class: 'fl-label muted' }, 'Tap a ship to pick it, tap a square to move it there, tap it again to turn it.');
  const shuffleBtn = h('button', { class: 'btn', onclick: () => shuffle() }, 'Shuffle');
  const startBtn = h('button', { class: 'btn', onclick: () => start() }, vs ? 'Ready' : 'Start');
  const quitBtn = h('button', { class: 'btn', onclick: () => giveUp() }, 'Give up');
  const controls = h('div', { class: 'controls' });
  const stage = h('div', { class: 'stage fl-stage' }, controls, statusEl, myLabel, h('div', { class: 'fl-summary' }, myTracker, theirTracker), myGrid, theirGrid);
  el.append(bar, limitEl, stage);

  // Exact square sizes in pixels (Safari won't shrink grid squares to a width by itself): the
  // big grid W wide and your fleet 58% of that. Start full width, measure how far the page
  // spills past the screen, and shrink the grids by just that much (never below 60%).
  const sizeGrids = () => {
    const full = Math.min(viewWidth() - 32, 440);
    const square = w => `${Math.floor((w - 2 * (size - 1)) / size)}px`;
    const apply = W => {
      stage.style.setProperty('--sq-big', square(W));
      stage.style.setProperty('--sq-small', square(W * 0.58));
    };
    stage.style.setProperty('--sq-place', square(full));
    apply(full);
    const over = document.documentElement.scrollHeight - window.innerHeight;
    if (over <= 0) return;
    if (g.phase === 'place') stage.style.setProperty('--sq-place', square(Math.max(full * 0.6, full - over - 2)));
    else apply(Math.max(full * 0.6, full - (over + 2) / 1.58));
  };

  // --- Drawing ---
  // An outline over a ship's squares: solid for a sunk ship, dashed for one shown at the end.
  const outline = (squares, cls) => {
    const rs = squares.map(k => Math.floor(k / size)), cs = squares.map(k => k % size);
    const r = Math.min(...rs), c = Math.min(...cs);
    return h('i', { class: `fl-wreck ${cls}`, style: `--r:${r};--c:${c};--h:${Math.max(...rs) - r + 1};--w:${Math.max(...cs) - c + 1}` });
  };
  function paint(gridEl, { ships, shots, showShips, selectedShip, lastShot, sunk }) {
    const owner = new Map();
    (ships || []).forEach((s, i) => cells(s, size).forEach(k => owner.set(k, i)));
    gridEl.querySelectorAll('.fl-cell').forEach((c, k) => {
      const v = shots ? shots[k] : 0, o = owner.get(k);
      c.className = 'fl-cell' + (v === MISS ? ' miss' : v === HIT ? ' hit' : v === SUNK ? ' sunk' : '') +
        (o != null && showShips ? ' ship' : '') +
        (o != null && o === selectedShip ? ' sel' : '') + (k === lastShot ? ' last' : '');
      // Your ships keep their colour when hit (a cross marks the hit); sunk ones lose it.
      c.style.background = o != null && showShips && v !== SUNK ? SHIP_COLOURS[o % SHIP_COLOURS.length] : '';
    });
    // Outlines for sunk ships, and at the end their ships still afloat (dashed). Ones already
    // drawn stay put, so a sinking plays its animation once, not on every move.
    const want = new Map((sunk || []).map(sq => [`sunk:${sq}`, [sq, 'sunk']]));
    if (!showShips && g.phase === 'over') {
      (ships || []).map(s => cells(s, size)).filter(sq => !sq.every(k => shots[k] === SUNK))
        .forEach(sq => want.set(`afloat:${sq}`, [sq, 'afloat']));
    }
    gridEl.querySelectorAll('.fl-wreck').forEach(w => { if (!want.delete(w.dataset.key)) w.remove(); });
    want.forEach(([sq, cls], key) => { const w = outline(sq, cls); w.dataset.key = key; gridEl.append(w); });
  }

  let sizedFor = null;
  function render() {
    const placing = g.phase === 'place';
    stage.classList.toggle('placing', placing);
    theirGrid.hidden = placing;
    theirTracker.hidden = placing;
    myTracker.hidden = placing;
    myLabel.hidden = !placing;
    controls.replaceChildren(...(placing ? [shuffleBtn, startBtn] : vs && g.phase !== 'over' ? [quitBtn] : []));
    controls.hidden = !controls.children.length;
    paint(myGrid, { ships: g.mine, shots: g.atMe, showShips: true, selectedShip: selected, lastShot: g.phase === 'battle' && turn() === 'me' ? g.lastAtMe : null, sunk: g.sunkMe });
    if (!placing) {
      paint(theirGrid, { ships: g.phase === 'over' ? (g.theirs || g.theirFleet) : null, shots: g.atThem, showShips: false, lastShot: g.last, sunk: g.sunkThem });
      // Their ships, longest first, with the sunk ones hollow.
      const gone = {};
      g.sunkThem.forEach(sq => { gone[sq.length] = (gone[sq.length] || 0) + 1; });
      theirTracker.replaceChildren(h('span', { class: 'fl-who muted' }, vs ? 'Friend' : 'Computer'), ...FLEETS[size].map(len => {
        const sunk = gone[len] > 0 && gone[len]--;
        return h('span', { class: 'fl-ship' + (sunk ? ' gone' : ''), style: `--len:${len}` });
      }));
      // Yours, in their own colours.
      const mine = g.mine.map((ship, i) => ({ ship, colour: SHIP_COLOURS[i % SHIP_COLOURS.length] })).sort((a, b) => b.ship.len - a.ship.len);
      myTracker.replaceChildren(h('span', { class: 'fl-who muted' }, 'You'), ...mine.map(({ ship, colour }) => {
        const sunk = cells(ship, size).every(k => g.atMe[k] === SUNK);
        return h('span', { class: 'fl-ship' + (sunk ? ' gone' : ''), style: `--len:${ship.len}${sunk ? '' : `;background:${colour}`}` });
      }));
    }
    theirGrid.classList.toggle('aim', g.phase === 'battle' && turn() === 'me' && g.pending == null && (!vs || g.ready.them));
    statusEl.textContent = statusText();
    // The battle screen has more on it than placing: fit the grids again when that changes. A
    // status line that wraps onto a second line can push the page over too: shrink to match.
    if (sizedFor !== placing) { sizedFor = placing; sizeGrids(); }
    else if (document.documentElement.scrollHeight > window.innerHeight) sizeGrids();
  }

  function statusText() {
    const them = vs ? 'Your friend' : 'The computer';
    if (g.phase === 'place') return vs ? 'Place your fleet, then tap Ready' : 'Place your fleet';
    if (g.phase === 'wait') return 'Waiting for your friend to place their fleet…';
    if (g.phase === 'over') return g.won ? 'You sank their fleet!' : g.quit === 'me' ? 'You gave up' : `${them} sank your fleet`;
    if (turn() === 'me') return g.pending != null ? 'Firing…' : g.note ? `${g.note} Your turn` : 'Your turn: fire at their waters';
    return `${g.note ? `${g.note} ` : ''}${them} is aiming…`;
  }

  // --- Placing ---
  function shuffle() {
    g.mine = randomFleet(size);
    selected = null;
    keep();
    render();
  }
  myGrid.addEventListener('click', e => {
    if (g.phase !== 'place') return;
    const c = e.target.closest('.fl-cell');
    if (!c) return;
    const k = +c.dataset.k, r = Math.floor(k / size), col = k % size;
    const on = g.mine.findIndex(s => cells(s, size).includes(k));
    if (on >= 0 && on === selected) {
      // Turn it, keeping the tapped square under it if possible.
      const s = g.mine[on], t = { ...s, down: !s.down, r, c: col };
      const tries = Array.from({ length: s.len }, (_, d) => (t.down ? { ...t, r: r - d } : { ...t, c: col - d }));
      const ok = tries.find(x => fits(g.mine, x, size, on));
      if (ok) g.mine[on] = ok; else toast('No room to turn it there.');
    } else if (on >= 0) selected = on;
    else if (selected != null) {
      const s = { ...g.mine[selected], r, c: col };
      if (fits(g.mine, s, size, selected)) g.mine[selected] = s; else toast('It doesn’t fit there.');
    }
    keep();
    render();
  });

  function start() {
    selected = null;
    if (!vs) g.phase = 'battle';
    else {
      g.ready.me = true;
      race.sendGame('fleet', g.battle, { k: 'ready' });
      begin();
    }
    keep();
    render();
  }
  // Both fleets placed: the one who sent the challenge fires first.
  function begin() {
    if (!g.ready.me) return;
    if (!g.ready.them) { g.phase = 'wait'; return; }
    if (g.phase === 'wait' || g.phase === 'place') g.phase = 'battle';
  }

  // --- Firing ---
  theirGrid.addEventListener('click', e => {
    const c = e.target.closest('.fl-cell');
    if (!c || g.phase !== 'battle' || turn() !== 'me' || g.pending != null) return;
    const k = +c.dataset.k;
    if (g.atThem[k]) return;
    g.shots++;
    g.last = k;
    if (vs) {
      g.pending = k;
      race.sendGame('fleet', g.battle, { k: 'shot', at: k });
      keep();
      return render();
    }
    const res = fire(g.theirs, g.atThem, k, size);
    landed(k, res);
  });

  // My shot came back.
  function landed(k, res) {
    if (res.hit) g.hits++;
    if (res.sunk) {
      res.sunk.forEach(i => { g.atThem[i] = SUNK; });
      g.sunkThem.push(res.sunk);
    } else g.atThem[k] = res.hit ? HIT : MISS;
    g.pending = null;
    g.note = res.sunk ? `You sank a ${res.sunk.length}!` : res.hit ? 'Hit!' : 'Miss.';
    if (res.over) return finish(true);
    keep();
    render();
    if (!vs) aiTimer = setTimeout(aiTurn, AI_DELAY);
  }

  // A shot at my fleet.
  function incoming(k) {
    const res = fire(g.mine, g.atMe, k, size);
    if (res.sunk) g.sunkMe.push(res.sunk);
    g.lastAtMe = k;
    g.note = res.sunk ? `${vs ? 'They' : 'It'} sank your ${res.sunk.length}.` : res.hit ? `${vs ? 'They' : 'It'} hit you.` : `${vs ? 'They' : 'It'} missed.`;
    return res;
  }

  function aiTurn() {
    if (g.phase !== 'battle' || turn() !== 'them') return;
    const k = aiShot(g.opts.difficulty, g.atMe, size, afloat(size, g.sunkMe));
    const res = incoming(k);
    if (res.over) return finish(false);
    keep();
    render();
  }

  // --- Friend's moves ---
  function onMove(m) {
    if (!vs || m.battle !== g.battle || g.phase === 'over') return;
    if (m.k === 'ready') { g.ready.them = true; begin(); }
    else if (m.k === 'shot') {
      if (g.atMe[m.at]) return; // already answered
      const res = incoming(m.at);
      race.sendGame('fleet', g.battle, { k: 'result', at: m.at, ...res, fleet: res.over ? g.mine : undefined });
      if (res.over) return finish(false);
    } else if (m.k === 'result') {
      if (g.pending !== m.at) return;
      if (m.over) {
        g.theirFleet = m.fleet;
        race.sendGame('fleet', g.battle, { k: 'reveal', fleet: g.mine });
      }
      return landed(m.at, m);
    } else if (m.k === 'quit') { g.quit = 'them'; return finish(true); }
    keep();
    render();
  }
  if (vs) cleanups.push(race.onGame(onMove));
  // The fleet that beat me, shown once the friend's phone sends it.
  if (vs) cleanups.push(race.onGame(m => {
    if (m.k === 'reveal' && m.battle === g.battle) { g.theirFleet = m.fleet; save(VS_KEY, g); render(); }
  }));

  function giveUp() {
    if (g.phase === 'over') return;
    if (vs && !confirm('Give up this battle? Your friend wins.')) return;
    g.quit = 'me';
    race.sendGame('fleet', g.battle, { k: 'quit' });
    finish(false);
  }

  // --- The end ---
  const nextHref = () => `${vs ? vsHref(g.opts) : aiHref(g.opts)}&k=${Date.now()}`;
  function finish(won) {
    clearTimeout(aiTimer);
    g.phase = 'over';
    g.won = won;
    g.note = null;
    keep();
    playtimer.stop();
    stage.classList.add('done');
    render();
    const seconds = Math.round(g.acc / 1000);
    if (won) stats.recordWin({ s: seconds, m: g.mode, d: vs ? 'friend' : g.opts.difficulty, n: size, shots: g.shots, hits: g.hits });
    else stats.recordFail();
    const raceInfo = vs ? race.settle('fleet', won, nextHref()) : null;
    const acc = g.shots ? Math.round((100 * g.hits) / g.shots) : 0;
    setTimeout(() => stage.append(h('div', { class: 'win card' },
      h('h2', {}, won ? 'Fleet sunk' : 'Fleet lost'),
      raceInfo ? null : h('p', { class: 'win-time' }, won ? 'You win' : vs ? 'Friend wins' : 'Computer wins'),
      h('p', { class: 'muted' }, `${g.shots} shots · ${acc}% hits · ${fmtTime(seconds)}`),
      raceInfo || h('div', { class: 'row-btns' },
        vs ? null : h('a', { class: 'btn big', href: nextHref() }, 'Play again'),
        h('a', { class: 'btn big ghost', href: HOME }, 'Menu')))), 600);
  }

  const clock = setInterval(() => {
    const now = Date.now();
    if (!document.hidden && g.phase !== 'over') g.acc += Math.max(0, now - last);
    last = now;
    timerEl.textContent = fmtTime(Math.floor(g.acc / 1000));
  }, 250);
  cleanups.push(() => clearInterval(clock));
  cleanups.push(() => clearTimeout(aiTimer));
  cleanups.push(autosave(keep));

  window.addEventListener('resize', sizeGrids);
  cleanups.push(() => window.removeEventListener('resize', sizeGrids));
  render();
  if (g.phase === 'over') stage.classList.add('done');
  else playtimer.start();
  // Back to a computer game where it was its turn.
  if (!vs && g.phase === 'battle' && turn() === 'them') aiTimer = setTimeout(aiTurn, AI_DELAY);

  return { resume: vs ? 'vs' : 1, unmount() { cleanups.forEach(fn => fn()); } };
}
