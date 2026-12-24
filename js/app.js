import { games, getGame } from './games.js';
import { h, header, toast, viewHeight } from './ui.js';
import * as playtimer from './playtimer.js';
import { renderSettings } from './settings.js';
import { applyTheme } from './theme.js';
import * as race from './race.js';
import { load } from './storage.js';

applyTheme(playtimer.getSettings().theme);

const app = document.getElementById('app');
let current = null;
let routeId = 0;
let updateReady = false; // an app update is waiting: load it at the next screen change
const playing = () => /\/play(\?|$)/.test(location.hash);

function parseHash() {
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  return { parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs || '') };
}

function renderHome(el) {
  // The home screen is exactly one screen tall: the grid's rows share whatever height is left,
  // so every game fits without scrolling (tiles drop their blurb when rows get short).
  const page = h('div', { class: 'home' });
  const fit = () => {
    if (!page.isConnected) return window.removeEventListener('resize', fit);
    const cs = getComputedStyle(el);
    page.style.height = `${Math.floor(viewHeight() - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom))}px`;
  };
  window.addEventListener('resize', fit);
  el.append(page);
  fit();
  page.append(
    header('Break It'),
    // Two columns; Settings fills the last spot.
    h('nav', { class: 'list menu-grid' },
      games.map(g => h('a', { class: 'tile', href: `#/game/${g.id}` },
        h('span', { class: 'tile-title' }, g.title),
        h('span', { class: 'tile-sub' }, g.blurb))),
      h('a', { class: 'tile ghost', href: '#/settings' },
        h('span', { class: 'tile-title' }, 'Settings'),
        h('span', { class: 'tile-sub' }, 'Theme, play time, stats'))),
    race.homeLine());
}

// Babas Game can be played sideways; every other screen stays upright. Locking only works in
// the installed app on some phones, so failures are ignored.
function setOrientation(anyWay) {
  const o = screen.orientation;
  try {
    if (anyWay) o?.unlock?.();
    else o?.lock?.('portrait')?.catch(() => {});
  } catch {}
}

async function route() {
  // An update arrived during a game: now that the screen is changing anyway, load it. The game
  // being left saves itself as the page goes.
  if (updateReady) return location.reload();
  const id = ++routeId;
  current?.unmount?.();
  current = null;
  playtimer.stop();
  race.leave();
  app.replaceChildren();
  window.scrollTo(0, 0);

  const { parts, query } = parseHash();
  setOrientation(parts[0] === 'game' && parts[1] === 'solitaire' && parts[2] === 'play');
  if (parts.length === 0) return renderHome(app);
  if (parts[0] === 'settings') return renderSettings(app);
  const game = parts[0] === 'game' && getGame(parts[1]);
  if (!game) return location.replace('#/');
  // Resuming with nothing to resume (the game was finished, or never got going): its menu.
  const resume = query.get('resume');
  if (parts[2] === 'play' && resume) {
    const kept = load(resume === 'vs' ? 'games.fleet.vs' : game.saveKey, null);
    if (!kept || kept.phase === 'over') return location.replace(`#/game/${game.id}`);
  }

  let mod;
  try {
    mod = await game.load();
    sessionStorage.removeItem('games.reloaded');
  } catch (err) {
    // Usually an app update arrived mid-session and the game's new code doesn't match what's
    // already loaded. One fresh reload fixes it; don't loop if it doesn't.
    if (!sessionStorage.getItem('games.reloaded')) {
      sessionStorage.setItem('games.reloaded', '1');
      return location.reload();
    }
    app.append(header('Couldn\'t open the game', '#/'), h('p', { class: 'muted center' }, 'Close the app completely and open it again.'));
    return;
  }
  if (id !== routeId) return;
  current = mod.mount(app, parts.slice(2), query) || null;
  // A new game's address says "start a new level", so a reload (an update, or the phone
  // reopening the app) would throw this one away. Point the address at resuming it instead;
  // the game saves itself whenever the app is hidden or closed.
  if (parts[2] === 'play' && !resume) history.replaceState(null, '', `#/game/${game.id}/play?resume=${current?.resume || 1}`);
}

// Every end-of-game card gets a small corner button that tucks it away, so the finished board
// can be studied; tapping it again brings the card back. It floats, so the card's layout is
// unchanged. (Added here once rather than in each game: any .win.card gets it.)
function addPeek(card) {
  card.dataset.peek = '';
  // A card that pops up under a finger ignores taps for a moment, so a quick second tap on the
  // winning move (or the delayed tap iPhones send after a touch) can't hit Next level.
  card.classList.add('arming');
  setTimeout(() => card.classList.remove('arming'), 700);
  const btn = h('button', { class: 'peek', 'aria-expanded': 'true' }, 'See board');
  btn.addEventListener('click', () => {
    const tucked = card.classList.toggle('peeking');
    btn.textContent = tucked ? 'Show result' : 'See board';
    btn.setAttribute('aria-expanded', String(!tucked));
  });
  card.prepend(btn);
}
new MutationObserver(() => app.querySelectorAll('.win.card:not([data-peek])').forEach(addPeek))
  .observe(app, { childList: true, subtree: true });

playtimer.onExpire(() => {
  current?.unmount?.('expired');
  current = null;
  location.hash = '#/';
  toast("Time's up. Your game is saved.", 4000);
});

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // When an update takes over, reload once so every file comes from the same version: straight
  // away, or after the game on screen if one is. (Skipped on the very first install.)
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    // Never in the middle of a game: wait for the next screen change (see route).
    if (playing()) updateReady = true;
    else location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
}
