import { h, header, fmtTime, chips, statTile, breakdown } from '../../js/ui.js';
import { load, save } from '../../js/storage.js';
import { summarize } from '../../js/stats.js';
import { preview } from '../../js/previews.js';
import { DIFFICULTIES, LENGTHS, STEPS } from './engine.js';
import { stats } from './stats.js';
import { mountBoard, getSavedGame, customHref, cap } from './board.js';

export const TITLE = 'Word Chain';
const HOME = '#/game/chain';
const CUSTOM_KEY = 'games.chain.custom';

export function mount(el, parts, query) {
  switch (parts[0]) {
    case 'custom': return renderCustom(el);
    case 'stats': return renderStats(el);
    case 'play': return mountBoard(el, query);
    default: return renderLanding(el);
  }
}

function renderLanding(el) {
  const saved = getSavedGame();
  el.append(
    header(TITLE, '#/'),
    preview('chain'),
    h('nav', { class: 'list' },
      saved && h('a', { class: 'btn big continue', href: `${HOME}/play?resume=1&k=${Date.now()}` },
        h('span', {}, 'Continue'),
        h('span', { class: 'continue-sub' }, `${saved.level.start.toUpperCase()} to ${saved.level.end.toUpperCase()} · ${cap(saved.opts.difficulty)} · ${fmtTime(saved.acc / 1000)}`)),
      h('a', { class: 'btn big', href: `${HOME}/play?mode=random` }, 'Random level'),
      h('a', { class: 'btn big', href: `${HOME}/custom` }, 'Custom level'),
      h('a', { class: 'btn big ghost', href: `${HOME}/stats` }, 'Stats')),
    h('details', { class: 'card how' },
      h('summary', {}, 'How to play'),
      h('p', {}, 'Get from the top word to the bottom word. Fill each blank with a common word that changes exactly one letter of the word above it, keeping the other letters in the same places. The last one must also be one letter away from the bottom word.'),
      h('p', {}, 'Tap a blank and type. Copy puts the word above into the blank, so you only change one letter; tap a letter to change just that one. The letter each step changed is coloured in. A red link means two words are more than one letter apart.'),
      h('p', {}, 'The number of blanks is always the fewest the change can take, so working back from the bottom word helps. Stuck? Hint fills in a word.')));
}

function renderCustom(el) {
  const cfg = { difficulty: 'medium', letters: 4, ...load(CUSTOM_KEY, {}) };
  el.append(
    header('Custom level', HOME),
    h('section', { class: 'card' },
      h('h2', {}, 'Difficulty'),
      chips(DIFFICULTIES.map(d => ({ value: d, label: cap(d) })), cfg.difficulty, 'Difficulty', v => { cfg.difficulty = v; }),
      h('p', { class: 'muted' }, DIFFICULTIES.map(d => `${cap(d)}: ${STEPS[d] - 1} blanks`).join('. ') + '.')),
    h('section', { class: 'card' },
      h('h2', {}, 'Letters'),
      chips(LENGTHS.map(n => ({ value: n, label: `${n} letters` })), cfg.letters, 'Letters', v => { cfg.letters = v; })),
    h('div', { class: 'foot' },
      h('button', { class: 'btn big', onclick: () => {
        save(CUSTOM_KEY, cfg);
        location.hash = customHref(cfg);
      } }, 'Start')));
}

function renderStats(el) {
  const st = stats.get();
  const all = summarize(st.results);
  el.append(...[
    header('Stats', HOME),
    h('div', { class: 'stats' },
      statTile('Chains solved', st.completed),
      statTile('Started', st.started),
      statTile('Hints used', st.results.reduce((a, r) => a + (r.h || 0), 0)),
      statTile('Average', fmtTime(all.avg)),
      statTile('Fastest', fmtTime(all.min)),
      statTile('Slowest', fmtTime(all.max))),
    breakdown('By difficulty', DIFFICULTIES.map(d => ({ label: cap(d), sum: summarize(st.results.filter(r => r.d === d)) }))),
    breakdown('By letters', LENGTHS.map(n => ({ label: `${n} letters`, sum: summarize(st.results.filter(r => r.n === n)) }))),
    st.completed ? null : h('p', { class: 'muted center' }, 'Solve a chain to see your times here.'),
  ].filter(Boolean));
}
