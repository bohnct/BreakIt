import { h, header, fmtTime } from '../../js/ui.js';
import { load, save, remove } from '../../js/storage.js';
import * as playtimer from '../../js/playtimer.js';
import { autosave } from '../../js/autosave.js';
import * as race from '../../js/race.js';
import { DIFFICULTIES, LENGTHS, newLevel, isWord, oneApart, changedAt, solved, hint } from './engine.js';
import { stats } from './stats.js';

const HOME = '#/game/chain';
const SAVE_KEY = 'games.chain.saved';
const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

export const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const getSavedGame = () => load(SAVE_KEY, null);

export function optsFromQuery(query) {
  if (query.get('mode') !== 'custom') {
    const r = Math.random();
    return { difficulty: r < 0.3 ? 'easy' : r < 0.7 ? 'medium' : 'hard', letters: 4 };
  }
  const n = +query.get('n');
  return {
    difficulty: DIFFICULTIES.includes(query.get('d')) ? query.get('d') : 'medium',
    letters: LENGTHS.includes(n) ? n : 4,
  };
}
export const customHref = o => `${HOME}/play?mode=custom&d=${o.difficulty}&n=${o.letters}`;

export function mountBoard(el, query) {
  const saved = query.get('resume') ? getSavedGame() : race.take('chain', query);
  remove(SAVE_KEY); // resumed, or replaced by this new game
  const mode = saved ? saved.mode : query.get('mode') === 'custom' ? 'custom' : 'random';
  const opts = saved ? saved.opts : optsFromQuery(query);
  const level = saved ? saved.level : newLevel(opts);
  if (!saved) stats.recordStart();
  const n = level.start.length, blanks = level.steps - 1;
  // Each blank as an array of letters ('' where empty).
  let rows = saved ? saved.rows : Array.from({ length: blanks }, () => Array(n).fill(''));
  let hints = saved ? saved.hints : 0;
  let acc = saved ? saved.acc : 0;
  let cur = 0, cursor = 0, over = false, last = Date.now();
  const cleanups = [];
  const wordOf = r => (r.every(Boolean) ? r.join('') : null);
  const word = i => wordOf(rows[i]);

  const timerEl = h('span', { class: 'timer' }, fmtTime(acc / 1000));
  const bar = header(`${cap(opts.difficulty)} · ${n} letters`, HOME);
  bar.querySelector('.bar-right').append(timerEl);
  const limitEl = h('div', { class: 'limit muted' });
  const showLimit = rem => { limitEl.textContent = rem == null ? '' : `Play time left ${fmtTime(rem / 1000)}`; };
  showLimit(playtimer.remainingMs());
  cleanups.push(playtimer.onTick(showLimit));

  const hintBtn = h('button', { class: 'btn', onclick: () => giveHint() }, 'Hint');
  const controls = h('div', { class: 'controls' },
    hintBtn,
    h('button', { class: 'btn', onclick: () => clearAll() }, 'Clear'));

  // The ladder: start, the blanks, end. Row r of the ladder is blank r - 1.
  const cellsOf = () => Array.from({ length: n }, (_, j) => h('span', { class: 'wc-cell', 'data-j': j }));
  const ladderRows = Array.from({ length: blanks + 2 }, (_, r) =>
    h('div', { class: `wc-row${r === 0 || r === blanks + 1 ? ' fixed' : ''}`, 'data-r': r }, cellsOf()));
  const links = Array.from({ length: blanks + 1 }, () => h('div', { class: 'wc-link' }));
  const ladder = h('div', { class: 'wc-ladder' }, ladderRows.flatMap((row, r) => (r ? [links[r - 1], row] : [row])));
  const note = h('p', { class: 'wc-note muted' });

  const keyBtn = (k, label = k, cls = '') => h('button', { class: `wc-key${cls}`, 'data-k': k, type: 'button' }, label);
  const keyboard = h('div', { class: 'wc-keys' },
    KEYS.map((row, i) => h('div', { class: 'wc-krow' },
      i === 2 && keyBtn('copy', 'Copy', ' wide'),
      [...row].map(k => keyBtn(k, k.toUpperCase())),
      i === 2 && keyBtn('back', '⌫', ' wide'))));
  const stage = h('div', { class: 'stage wc-stage' }, controls, ladder, note, keyboard);
  el.append(bar, limitEl, stage);

  // --- Drawing ---
  function render() {
    const chain = [level.start, ...rows.map(wordOf), level.end];
    ladderRows.forEach((row, r) => {
      const letters = r === 0 ? level.start : r === blanks + 1 ? level.end : rows[r - 1];
      const w = chain[r];
      // The letter this word changed from the one above, when both are known.
      const at = r > 0 && w && chain[r - 1] ? changedAt(chain[r - 1], w) : -1;
      [...row.children].forEach((c, j) => {
        c.textContent = letters[j] || '';
        c.classList.toggle('changed', j === at);
        c.classList.toggle('cursor', !over && r - 1 === cur && j === cursor);
      });
      row.classList.toggle('active', !over && r - 1 === cur);
      row.classList.toggle('wrong', r > 0 && r <= blanks && !!w && !isWord(w));
    });
    // A link turns red when both words around it are in but more than one letter apart.
    links.forEach((l, i) => l.classList.toggle('broken', !!chain[i] && !!chain[i + 1] && !oneApart(chain[i], chain[i + 1])));
    const bad = rows.findIndex((_, i) => word(i) && !isWord(word(i)));
    note.textContent = bad >= 0 ? `${word(bad).toUpperCase()} isn't in the word list.`
      : links.some(l => l.classList.contains('broken')) ? 'Each step changes exactly one letter.'
      : `Change one letter at a time. ${hints ? `Hints used: ${hints}` : ''}`;
  }

  // --- Typing ---
  function select(i, j) {
    cur = Math.max(0, Math.min(blanks - 1, i));
    cursor = j ?? Math.max(0, rows[cur].indexOf(''));
    if (j == null && rows[cur].every(Boolean)) cursor = n - 1;
  }
  function type(ch) {
    rows[cur][cursor] = ch;
    const next = rows[cur].indexOf('', cursor + 1);
    if (next >= 0) cursor = next;
    else if (rows[cur].every(Boolean)) {
      // Row done: move on to the next blank still open, if it's a word.
      const open = rows.findIndex(r => r.includes(''));
      if (isWord(rows[cur].join('')) && open >= 0) select(open);
      else cursor = Math.min(n - 1, cursor + 1);
    } else cursor = Math.min(n - 1, cursor + 1);
  }
  function back() {
    if (!rows[cur][cursor] && cursor > 0) cursor--;
    rows[cur][cursor] = '';
  }
  // Copy the nearest word above (or below) into this row, to change one letter of it.
  function copy() {
    const chain = [level.start, ...rows.map(wordOf), level.end];
    const from = chain.slice(0, cur + 1).reverse().find(Boolean) ?? level.end;
    rows[cur] = [...from];
    cursor = 0;
  }
  function press(k) {
    if (over) return;
    if (k === 'back') back();
    else if (k === 'copy') copy();
    else if (/^[a-z]$/.test(k)) type(k);
    else return;
    after();
  }
  function after() {
    render();
    if (solved(level, rows.map(wordOf))) finish();
  }

  keyboard.addEventListener('click', e => { const b = e.target.closest('.wc-key'); if (b) press(b.dataset.k); });
  ladder.addEventListener('click', e => {
    const row = e.target.closest('.wc-row'), cell = e.target.closest('.wc-cell');
    if (over || !row || row.classList.contains('fixed')) return;
    select(+row.dataset.r - 1, cell ? +cell.dataset.j : null);
    render();
  });
  const onKey = e => {
    if (over || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'backspace') press('back');
    else if (k === 'arrowup' || k === 'arrowdown') { select(cur + (k === 'arrowup' ? -1 : 1)); render(); }
    else if (k === 'arrowleft' || k === 'arrowright') { cursor = Math.max(0, Math.min(n - 1, cursor + (k === 'arrowleft' ? -1 : 1))); render(); }
    else if (/^[a-z]$/.test(k)) press(k);
    else return;
    e.preventDefault();
  };
  document.addEventListener('keydown', onKey);
  cleanups.push(() => document.removeEventListener('keydown', onKey));

  function giveHint() {
    if (over) return;
    const next = hint(level, rows.map(wordOf));
    if (!next) return;
    hints++;
    rows[next.i] = [...next.word];
    const open = rows.findIndex(r => r.includes(''));
    select(open >= 0 ? open : next.i);
    after();
  }
  function clearAll() {
    if (over) return;
    rows = rows.map(() => Array(n).fill(''));
    select(0);
    render();
  }

  const nextHref = () => `${mode === 'custom' ? customHref(opts) : `${HOME}/play?mode=random`}&k=${Date.now()}`;
  function finish() {
    over = true;
    remove(SAVE_KEY);
    playtimer.stop();
    controls.hidden = true;
    keyboard.hidden = true;
    stage.classList.add('done');
    render();
    const seconds = Math.round(acc / 1000);
    stats.recordWin({ s: seconds, m: mode, d: opts.difficulty, n, h: hints });
    const raceInfo = race.finish('chain', seconds, nextHref());
    setTimeout(() => stage.append(h('div', { class: 'win card' },
      h('h2', {}, 'Chained'),
      h('p', { class: 'win-time' }, fmtTime(seconds)),
      hints ? h('p', { class: 'muted' }, `${hints} hint${hints === 1 ? '' : 's'}`) : null,
      raceInfo || h('div', { class: 'row-btns' },
        h('a', { class: 'btn big', href: nextHref() }, 'Next level'),
        h('a', { class: 'btn big ghost', href: HOME }, 'Menu')))), 500);
  }

  const clock = setInterval(() => {
    const now = Date.now();
    if (!document.hidden && !over) acc += Math.max(0, now - last);
    last = now;
    timerEl.textContent = fmtTime(Math.floor(acc / 1000));
  }, 250);
  cleanups.push(() => clearInterval(clock));
  const snapshot = () => ({ mode, opts, level, rows, hints, acc });
  if (!saved) race.share('chain', snapshot());
  cleanups.push(autosave(() => { if (!over) save(SAVE_KEY, snapshot()); }));

  select(Math.max(0, rows.findIndex(r => r.includes(''))));
  render();
  playtimer.start();

  return { unmount() { cleanups.forEach(fn => fn()); } };
}
