import { h, header, fmtTime, chips, statTile } from '../../js/ui.js';
import { load, save } from '../../js/storage.js';
import { preview } from '../../js/previews.js';
import * as race from '../../js/race.js';
import { DIFFICULTIES, SIZES, FLEETS } from './engine.js';
import { stats } from './stats.js';
import { mountBoard, getSaved, getSavedVs, aiHref, vsHref, cap } from './board.js';

export const TITLE = 'Sink the Fleet';
const HOME = '#/game/fleet';
const CUSTOM_KEY = 'games.fleet.custom';
const custom = () => ({ difficulty: 'medium', size: 10, ...load(CUSTOM_KEY, {}) });

export function mount(el, parts, query) {
  switch (parts[0]) {
    case 'custom': return renderCustom(el);
    case 'stats': return renderStats(el);
    case 'play': return mountBoard(el, query);
    default: return renderLanding(el);
  }
}

function renderLanding(el) {
  const saved = getSaved(), savedVs = getSavedVs();
  const friend = h('div');
  const drawFriend = () => {
    if (!friend.isConnected && friend.dataset.drawn) return false;
    friend.dataset.drawn = '1';
    friend.replaceChildren(...(!race.isConnected() ? [] : race.isMyPick()
      ? [h('a', { class: 'btn big', href: vsHref(custom()) }, 'Battle your friend')]
      : [h('p', { class: 'muted center' }, 'Connected: your friend picks the next game.')]));
  };
  drawFriend();
  race.onChange(drawFriend);
  el.append(
    header(TITLE, '#/'),
    preview('fleet'),
    h('nav', { class: 'list' },
      savedVs && h('a', { class: 'btn big continue', href: `${HOME}/play?resume=vs&k=${Date.now()}` },
        h('span', {}, 'Continue battle'),
        h('span', { class: 'continue-sub' }, `vs Friend · ${savedVs.shots} shots · ${fmtTime(savedVs.acc / 1000)}`)),
      saved && h('a', { class: 'btn big continue', href: `${HOME}/play?resume=1&k=${Date.now()}` },
        h('span', {}, 'Continue'),
        h('span', { class: 'continue-sub' }, `vs Computer · ${cap(saved.opts.difficulty)} · ${saved.shots} shots`)),
      friend,
      h('a', { class: 'btn big', href: aiHref(custom()) }, 'Play the computer'),
      h('a', { class: 'btn big', href: `${HOME}/custom` }, 'Settings for a new game'),
      h('a', { class: 'btn big ghost', href: `${HOME}/stats` }, 'Stats')),
    h('details', { class: 'card how' },
      h('summary', {}, 'How to play'),
      h('p', {}, 'Each side hides a fleet of ships on a grid. Ships lie straight, across or down, and never overlap. Take turns firing at a square of the other side\'s waters: a miss shows a dot, a hit turns orange, and when every square of a ship is hit it is sunk and turns red. Sink the whole fleet first to win.'),
      h('p', {}, 'Before the battle, place your fleet: Shuffle for a new layout, or tap a ship, then a square to move it there; tap it again to turn it. Your fleet sits below the big grid, showing where the other side has fired.'),
      h('p', {}, 'Against the computer: Easy fires mostly at random, Medium hunts in a checkerboard and follows up hits, Hard works out where ships can still be. Against a friend (connect in Settings): on your pick, tap Battle your friend. Each phone answers the shots at its own fleet, so neither sees the other\'s ships until the end.')));
}

function renderCustom(el) {
  const cfg = custom();
  el.append(
    header('New game', HOME),
    h('section', { class: 'card' },
      h('h2', {}, 'Computer'),
      chips(DIFFICULTIES.map(d => ({ value: d, label: cap(d) })), cfg.difficulty, 'Computer', v => { cfg.difficulty = v; })),
    h('section', { class: 'card' },
      h('h2', {}, 'Grid'),
      chips(SIZES.map(n => ({ value: n, label: `${n}×${n}` })), cfg.size, 'Grid', v => { cfg.size = v; }),
      h('p', { class: 'muted' }, SIZES.map(n => `${n}×${n}: ships of ${FLEETS[n].join(', ')}`).join('. ') + '. The grid also applies to battles with a friend.')),
    h('div', { class: 'foot' },
      h('button', { class: 'btn big', onclick: () => {
        save(CUSTOM_KEY, cfg);
        location.hash = aiHref(cfg);
      } }, 'Start')));
}

function renderStats(el) {
  const st = stats.get();
  const wins = st.results, played = wins.length + st.failed;
  const shots = wins.reduce((a, r) => a + r.shots, 0), hits = wins.reduce((a, r) => a + r.hits, 0);
  const row = (label, rs, lost) => h('div', { class: 'row' }, h('span', {}, label), h('span', { class: 'muted' },
    `${rs.length} won${lost != null ? ` · ${lost} lost` : ''}${rs.length ? ` · best ${Math.min(...rs.map(r => r.shots))} shots` : ''}`));
  el.append(...[
    header('Stats', HOME),
    h('div', { class: 'stats' },
      statTile('Won', wins.length),
      statTile('Lost', st.failed),
      statTile('Win rate', played ? `${Math.round((100 * wins.length) / played)}%` : '–'),
      statTile('Fewest shots', wins.length ? Math.min(...wins.map(r => r.shots)) : '–'),
      statTile('Average shots', wins.length ? Math.round(shots / wins.length) : '–'),
      statTile('Hit rate', shots ? `${Math.round((100 * hits) / shots)}%` : '–')),
    h('section', { class: 'card' },
      h('h2', {}, 'Wins by opponent'),
      ...DIFFICULTIES.map(d => row(`Computer · ${cap(d)}`, wins.filter(r => r.d === d))),
      row('Friend', wins.filter(r => r.d === 'friend'))),
    wins.length || st.failed ? null : h('p', { class: 'muted center' }, 'Finish a battle to see your record here.'),
  ].filter(Boolean));
}
