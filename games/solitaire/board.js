import { h, header, fmtTime, viewWidth, viewHeight, zoom } from '../../js/ui.js';
import { load, save, remove } from '../../js/storage.js';
import * as playtimer from '../../js/playtimer.js';
import { autosave } from '../../js/autosave.js';
import * as race from '../../js/race.js';
import { suit, rank, SUITS, RANKS, apply, toFoundation, toColumn, canDraw, won, newDeal, clone } from './engine.js';
import { stats } from './stats.js';

const HOME = '#/game/solitaire';
const SAVE_KEY = 'games.solitaire.saved';
const GAP = 5;

export const getSavedGame = () => load(SAVE_KEY, null);
export const passesLabel = p => (p < 0 ? 'Unlimited' : p === 1 ? '1 pass' : `${p} passes`);

export function optsFromQuery(query) {
  if (query.get('mode') !== 'custom') return { draw: Math.random() < 0.5 ? 1 : 3, passes: -1, winnable: true };
  return {
    draw: query.get('d') === '3' ? 3 : 1,
    passes: [-1, 1, 3].includes(+query.get('p')) ? +query.get('p') : -1,
    winnable: query.get('w') !== '0',
  };
}

export const customHref = o => `${HOME}/play?mode=custom&d=${o.draw}&p=${o.passes}&w=${o.winnable ? 1 : 0}`;

// Deal off the main thread: checking a deal is winnable can take a moment. If the worker can't
// run or goes quiet, fall back to a quick check here so the game always opens within seconds.
function dealAsync(opts) {
  return new Promise(resolve => {
    let done = false;
    const finish = r => { if (!done) { done = true; resolve(r); } };
    const fallback = () => setTimeout(() => finish(newDeal(opts, 600)), 30);
    let worker;
    try {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    } catch {
      return fallback();
    }
    const watchdog = setTimeout(() => { worker.terminate(); fallback(); }, 7000);
    worker.onmessage = e => { clearTimeout(watchdog); worker.terminate(); finish(e.data); };
    worker.onerror = () => { clearTimeout(watchdog); worker.terminate(); fallback(); };
    worker.postMessage(opts);
  });
}

// A winnable deal is prepared in the background while you play, so the next game opens at once.
const NEXT_KEY = 'games.solitaire.next';
const optsKey = o => `${o.draw}/${o.passes}/${o.winnable ? 1 : 0}`;
function takePrepared(opts) {
  const next = load(NEXT_KEY, null);
  if (!next || next.key !== optsKey(opts)) return null;
  remove(NEXT_KEY);
  return next.state;
}
function prepareNext(opts) {
  dealAsync(opts).then(({ state, checked }) => {
    if (checked || !opts.winnable) save(NEXT_KEY, { key: optsKey(opts), state });
  });
}

function cardFace(c) {
  const s = SUITS[suit(c)] + '︎', r = RANKS[rank(c)];
  return `<span class="sol-corner">${r}<br>${s}</span><span class="sol-pip">${s}</span>`;
}

export function mountBoard(el, query) {
  const saved = query.get('resume') ? getSavedGame() : race.take('solitaire', query);
  const mode = saved ? saved.mode : query.get('mode') === 'custom' ? 'custom' : 'random';
  const opts = saved ? saved.opts : optsFromQuery(query);
  // A random game uses whichever random-style deal is already prepared, draw 1 or 3.
  const waiting = load(NEXT_KEY, null);
  if (!saved && mode === 'random' && waiting?.key.endsWith('/-1/1')) opts.draw = +waiting.key[0];

  let alive = true;
  const cleanups = [];
  const timerEl = h('span', { class: 'timer' }, '0:00');
  const bar = header(`Draw ${opts.draw}${opts.passes < 0 ? '' : ` · ${passesLabel(opts.passes)}`}`, HOME);
  bar.querySelector('.bar-right').append(timerEl);
  const limitEl = h('div', { class: 'limit muted' });
  const stage = h('div', { class: 'stage' }, h('div', { class: 'loading' }, h('div', { class: 'spinner' }), 'Baba is shuffling…'));
  el.append(bar, limitEl, stage);
  // Let the page grow wider than usual so the table can spread out in landscape.
  el.classList.add('wide');
  cleanups.push(() => el.classList.remove('wide'));

  const showLimit = rem => { limitEl.textContent = rem == null ? '' : `Play time left ${fmtTime(rem / 1000)}`; };
  showLimit(playtimer.remainingMs());
  cleanups.push(playtimer.onTick(showLimit));

  remove(SAVE_KEY); // resumed, or replaced by this new game
  const ready = saved ? null : takePrepared(opts);
  if (saved) {
    start(saved.initial, saved.state, saved.acc);
  } else if (ready) {
    stats.recordStart();
    start(ready);
    prepareNext(opts);
  } else {
    dealAsync(opts).then(({ state }) => {
      if (!alive) return;
      stats.recordStart();
      start(state);
      prepareNext(opts);
    });
  }

  function start(initial, resumeState, resumeAcc = 0) {
    let s = clone(resumeState || initial);
    let history = [], over = false, acc = resumeAcc, last = Date.now(), finishing = null;

    const table = h('div', { class: 'sol-table' });
    const status = h('div', { class: 'sol-status muted' });
    const els = new Map();
    for (let c = 1; c <= 52; c++) {
      const e = h('div', { class: `sol-card s${suit(c)}`, 'data-c': c, html: cardFace(c) });
      els.set(c, e);
      table.append(e);
    }
    const slots = [];
    const slot = (cls, label = '') => {
      const e = h('div', { class: `sol-slot ${cls}` }, label);
      table.prepend(e);
      slots.push(e);
      return e;
    };
    const stockSlot = slot('stock');
    const foundSlots = [0, 1, 2, 3].map(k => slot('found', SUITS[k] + '︎'));
    const colSlots = [0, 1, 2, 3, 4, 5, 6].map(() => slot('col'));

    // --- Layout ---
    // Portrait: stock, waste and foundations in a row above the seven columns.
    // Landscape: stock and waste on the left, foundations in a 2×2 block on the right, so the
    // columns get the full height of the screen.
    let cw = 40, ch = 56, land = false;
    // Space left for the table: the page's own width (inside the side padding, which on iPhones
    // includes the notch) and the height down to the bottom padding (which includes the home bar).
    const room = () => {
      const cs = getComputedStyle(el);
      return {
        w: el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
        h: viewHeight() - table.getBoundingClientRect().top / zoom() - parseFloat(cs.paddingBottom),
      };
    };
    const size = () => {
      land = viewWidth() > viewHeight() * 1.15;
      // Landscape: the buttons and the move count share one short row above the table.
      stage.classList.toggle('sol-land', land);
      if (land) controls.append(status);
      else stage.insertBefore(status, table);
      let W;
      if (land) {
        // 11 card widths: 2 on the left, 7 columns, 2 on the right, with wider gaps between groups.
        // The 2×2 foundations need just over two card heights, and the columns a little more.
        const r = room();
        const fitW = (Math.min(r.w, 1000) - GAP * 14) / 11;
        const fitH = (r.h - GAP * 2) / 2.3 / 1.42;
        cw = Math.max(24, Math.floor(Math.min(fitW, fitH)));
        ch = Math.round(cw * 1.42);
        W = cw * 11 + GAP * 14;
      } else {
        W = Math.min(viewWidth() - 32, 528);
        cw = Math.floor((W - GAP * 6) / 7);
        ch = Math.round(cw * 1.42);
      }
      table.style.width = `${W}px`;
      table.style.setProperty('--cw', `${cw}px`);
      table.style.setProperty('--ch', `${ch}px`);
      render();
    };
    const tabX0 = () => (land ? (cw + GAP) * 2 + GAP * 2 : 0);
    const colX = i => tabX0() + i * (cw + GAP);
    const tabY = () => (land ? 0 : ch + GAP * 3);
    const stockPos = () => [0, 0];
    const wastePos = () => (land ? [cw + GAP, 0] : [colX(1), 0]);
    const foundPos = k => (land
      ? [colX(7) + GAP * 2 + (k % 2) * (cw + GAP), (k >> 1) * (ch + GAP)]
      : [colX(3 + k), 0]);

    function columnOffsets(p) {
      const maxH = land ? Math.max(ch * 1.3, room().h - GAP * 2) : Math.max(ch * 2, viewHeight() - table.getBoundingClientRect().top / zoom() - tabY() - 30);
      let down = ch * 0.14, up = ch * 0.3;
      const need = p.reduce((a, c, i) => a + (i === p.length - 1 ? 0 : c < 0 ? down : up), 0) + ch;
      if (need > maxH) {
        const k = (maxH - ch) / (need - ch);
        down *= k;
        up *= k;
      }
      return { down, up };
    }

    function render() {
      const place = (c, x, y, z, faceUp) => {
        const e = els.get(Math.abs(c));
        e.style.transform = `translate(${x}px, ${y}px)`;
        e.style.zIndex = z;
        e.classList.toggle('back', !faceUp);
        e.hidden = false;
      };
      stockSlot.style.transform = `translate(${stockPos()[0]}px, ${stockPos()[1]}px)`;
      stockSlot.textContent = s.stock.length ? '' : canDraw(s) ? '↻' : '';
      foundSlots.forEach((e, k) => { e.style.transform = `translate(${foundPos(k)[0]}px, ${foundPos(k)[1]}px)`; });
      colSlots.forEach((e, k) => { e.style.transform = `translate(${colX(k)}px, ${tabY()}px)`; });

      s.stock.forEach((c, i) => place(c, stockPos()[0], stockPos()[1], 10 + i, false));
      const fan = s.draw === 3 ? Math.min(3, s.waste.length) : 1;
      s.waste.forEach((c, i) => {
        const fromEnd = s.waste.length - 1 - i;
        const step = fromEnd < fan ? fan - 1 - fromEnd : 0;
        const [wx, wy] = wastePos();
        // Landscape fans the waste downward, so the top cards' corners still show.
        if (land) place(c, wx, wy + step * ch * 0.28, 100 + i, true);
        else place(c, wx + step * cw * 0.32, wy, 100 + i, true);
      });
      s.found.forEach((n, k) => {
        for (let r = 1; r <= 13; r++) {
          const c = k * 13 + r;
          if (r <= n) place(c, foundPos(k)[0], foundPos(k)[1], 200 + r, true);
        }
      });
      s.tab.forEach((p, col) => {
        const { down, up } = columnOffsets(p);
        let y = tabY();
        p.forEach((c, i) => {
          place(c, colX(col), y, 300 + i, c > 0);
          y += c < 0 ? down : up;
        });
      });
      // Highest point the table reaches, so the page leaves room for it.
      let bottom = land ? ch * 2 + GAP : tabY() + ch;
      s.tab.forEach(p => {
        const { down, up } = columnOffsets(p);
        bottom = Math.max(bottom, tabY() + p.slice(0, -1).reduce((a, c) => a + (c < 0 ? down : up), 0) + ch);
      });
      table.style.height = `${bottom}px`;
      const passesLeft = s.passes < 0 ? '' : ` · ${Math.max(0, s.passes - 1 - s.passesUsed)} passes left`;
      status.textContent = `Moves ${s.moves}${passesLeft}`;
    }

    // --- Moves ---
    const commit = next => {
      history.push(s);
      s = next;
      render();
      if (won(s)) return win();
      maybeFinish();
    };

    // Where a card currently is.
    function locate(c) {
      if (s.waste[s.waste.length - 1] === c) return { from: 'waste' };
      if (s.found[suit(c)] === rank(c)) return { from: 'found', suit: suit(c) };
      for (let col = 0; col < 7; col++) {
        const i = s.tab[col].indexOf(c);
        if (i >= 0) return { from: col, index: i };
      }
      return null;
    }

    const lead = loc => (loc.from === 'waste' ? s.waste[s.waste.length - 1]
      : loc.from === 'found' ? loc.suit * 13 + s.found[loc.suit] : s.tab[loc.from][loc.index]);
    const single = loc => typeof loc.from !== 'number' || loc.index === s.tab[loc.from].length - 1;

    function tryMove(loc, to) {
      const c = lead(loc);
      if (to === 'found') {
        if (!single(loc) || loc.from === 'found' || !toFoundation(s, c)) return false;
      } else if (to === loc.from || !toColumn(s, c, to)) return false;
      commit(apply(s, { ...loc, to }));
      return true;
    }

    // Tap: send the card to the best place it can go.
    function smartMove(loc) {
      if (loc.from === 'found') return false; // drag a foundation card down; a tap shouldn't
      if (tryMove(loc, 'found')) return true;
      const cols = [0, 1, 2, 3, 4, 5, 6].sort((a, b) => (s.tab[a].length ? 0 : 1) - (s.tab[b].length ? 0 : 1));
      // Don't shuffle a king (with its run) from the bottom of a column to another empty one.
      for (const col of cols) {
        if (typeof loc.from === 'number' && loc.index === 0 && !s.tab[col].length) continue;
        if (tryMove(loc, col)) return true;
      }
      return false;
    }

    const shake = c => {
      const e = els.get(c);
      e.classList.remove('shake');
      void e.offsetWidth;
      e.classList.add('shake');
    };

    // Once everything is face up and the stock is used, finish the game for the player.
    function maybeFinish() {
      if (finishing || over || s.stock.length || s.waste.length || s.tab.some(p => p.some(c => c < 0))) return;
      finishing = setInterval(() => {
        for (let col = 0; col < 7; col++) {
          const p = s.tab[col], c = p[p.length - 1];
          if (c != null && toFoundation(s, c)) { commit(apply(s, { from: col, index: p.length - 1, to: 'found' })); return; }
        }
      }, 110);
      cleanups.push(() => clearInterval(finishing));
    }

    // --- Input: tap or drag ---
    let drag = null;
    const pointIn = (e, x, y, w, hh) => {
      const r = table.getBoundingClientRect(), z = zoom(), px = (e.clientX - r.left) / z, py = (e.clientY - r.top) / z;
      return px >= x && px <= x + w && py >= y && py <= y + hh;
    };
    table.addEventListener('pointerdown', e => {
      if (over || finishing) return;
      const cardEl = e.target.closest('.sol-card');
      if (!cardEl) {
        if (e.target === stockSlot && canDraw(s)) commit(apply(s, { draw: true }));
        return;
      }
      const c = +cardEl.dataset.c;
      if (s.stock.includes(c)) { if (canDraw(s)) commit(apply(s, { draw: true })); return; }
      const loc = locate(c);
      if (!loc || (typeof loc.from === 'number' && s.tab[loc.from][loc.index] < 0)) return;
      e.preventDefault();
      table.setPointerCapture(e.pointerId);
      const group = typeof loc.from === 'number' ? s.tab[loc.from].slice(loc.index) : [c];
      drag = { loc, c, group, sx: e.clientX, sy: e.clientY, moved: false };
    });
    table.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = (e.clientX - drag.sx) / zoom(), dy = (e.clientY - drag.sy) / zoom();
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      drag.group.forEach((c, i) => {
        const el2 = els.get(c);
        el2.classList.add('dragging');
        el2.style.zIndex = 1000 + i;
        el2.style.translate = `${dx}px ${dy}px`;
      });
    });
    const endDrag = e => {
      if (!drag) return;
      const d = drag;
      drag = null;
      d.group.forEach(c => {
        const el2 = els.get(c);
        el2.classList.remove('dragging');
        el2.style.translate = '';
      });
      if (!d.moved) {
        if (!smartMove(d.loc)) shake(d.c);
        return;
      }
      // Dropped on a foundation, or on a column.
      for (let k = 0; k < 4; k++) {
        if (pointIn(e, foundPos(k)[0] - GAP, foundPos(k)[1] - GAP, cw + GAP * 2, ch + GAP * 2) && tryMove(d.loc, 'found')) return;
      }
      const r = table.getBoundingClientRect(), z = zoom();
      const px = (e.clientX - r.left) / z;
      const col = Math.max(0, Math.min(6, Math.floor((px - tabX0() + GAP / 2) / (cw + GAP))));
      const inCols = land ? px > tabX0() - GAP && px < colX(7) : (e.clientY - r.top) / z > tabY() - GAP;
      if (inCols && tryMove(d.loc, col)) return;
      render();
    };
    table.addEventListener('pointerup', endDrag);
    table.addEventListener('pointercancel', () => { drag = null; render(); });

    // --- Clock, controls and end of game ---
    const clock = setInterval(() => {
      const now = Date.now();
      if (!document.hidden && !over) acc += Math.max(0, now - last);
      last = now;
      timerEl.textContent = fmtTime(Math.floor(acc / 1000));
    }, 250);
    cleanups.push(() => clearInterval(clock));

    const undo = () => {
      if (over || finishing || !history.length) return;
      s = history.pop();
      render();
    };
    const restart = () => {
      if (over || finishing) return;
      history.push(s);
      s = clone(initial);
      render();
    };
    const nextHref = () => `${mode === 'custom' ? customHref(opts) : `${HOME}/play?mode=random`}&k=${Date.now()}`;
    const controls = h('div', { class: 'controls' },
      h('button', { class: 'btn', onclick: undo }, 'Undo'),
      h('button', { class: 'btn', onclick: restart }, 'Restart'),
      h('a', { class: 'btn', href: nextHref() }, 'New deal'));

    function win() {
      over = true;
      clearInterval(finishing);
      remove(SAVE_KEY);
      playtimer.stop();
      controls.hidden = true;
      const seconds = Math.round(acc / 1000);
      stats.recordWin({ s: seconds, m: mode, d: opts.draw, moves: s.moves });
      const raceInfo = race.finish('solitaire', seconds, nextHref());
      stage.append(h('div', { class: 'win card' },
        h('h2', {}, 'Baba would be proud'),
        h('p', { class: 'win-time' }, fmtTime(seconds)),
        h('p', { class: 'muted' }, `${s.moves} moves`),
        raceInfo || h('div', { class: 'row-btns' },
          h('a', { class: 'btn big', href: nextHref() }, 'Next deal'),
          h('a', { class: 'btn big ghost', href: HOME }, 'Menu'))));
    }

    const snapshot = () => ({ mode, opts, initial, state: s, acc });
    if (!resumeState) race.share('solitaire', snapshot());
    cleanups.push(autosave(() => { if (!over) save(SAVE_KEY, snapshot()); }));

    stage.replaceChildren(status, table, controls);
    size();
    // iPhones can report the old size while still turning, so look again once it has settled.
    let settle;
    const resized = () => { size(); clearTimeout(settle); settle = setTimeout(size, 350); };
    window.addEventListener('resize', resized);
    window.addEventListener('orientationchange', resized);
    cleanups.push(() => {
      clearTimeout(settle);
      window.removeEventListener('resize', resized);
      window.removeEventListener('orientationchange', resized);
    });
    playtimer.start();
    maybeFinish();
  }

  return {
    unmount() {
      alive = false;
      cleanups.forEach(fn => fn());
    },
  };
}
