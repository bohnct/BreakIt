// Race a friend: two phones play the same level and compare times. Connect from Settings: one
// phone hosts and shows a code, the other types it in. PeerJS's free public server only
// introduces the phones; after that they talk directly. Picks alternate, host first.
//
// Each puzzle board makes three calls:
//   race.take(id, query)     on mount: the friend's level (a save object), or null
//   race.share(id, snapshot) when a new level starts: sent to the friend if it's your pick
//   race.finish(id, seconds) on a win
// The level travels as the game's own save object, so the friend's board simply resumes it.
import { games } from './games.js';
import { h, toast, fmtTime } from './ui.js';

const PREFIX = 'breakit-race-';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L or O to mix up with numbers

let Peer = null, peer = null, conn = null;
let status = 'off'; // off | hosting | joining | on
let code = '', myPick = false;
let pending = null; // a level the friend picked, waiting for you to tap Play
let race = null;    // the latest race: { id, game, mine, theirs, out }
let playing = false; // its level is on screen now
let attempt = 0;
const listeners = new Set();

export const getStatus = () => ({ status, code, myPick });
// fn is dropped once it returns false, so a screen can unsubscribe when it's gone.
export function onChange(fn) { listeners.add(fn); }
function changed() { listeners.forEach(fn => { if (fn() === false) listeners.delete(fn); }); }

const title = id => games.find(g => g.id === id)?.title ?? 'a game';
const cap = s => s[0].toUpperCase() + s.slice(1);
function describe(game, snap) {
  const d = snap.opts?.difficulty ?? snap.difficulty;
  return typeof d === 'string' ? `${title(game)} · ${cap(d)}` : title(game);
}

// --- Connecting ---

function loadPeer() {
  if (Peer) return Promise.resolve(Peer);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'js/vendor/peerjs.min.js';
    s.onload = () => resolve(Peer = window.Peer);
    s.onerror = () => reject(new Error('load'));
    document.head.append(s);
  });
}

async function newPeer(id) {
  try { await loadPeer(); } catch { return fail('Couldn\'t start. Are you online?'); }
  peer = id ? new Peer(id) : new Peer();
  peer.on('error', err => {
    if (err.type === 'unavailable-id') { peer.destroy(); host(); } // code taken: pick another
    else if (err.type === 'peer-unavailable') fail(`No one is hosting ${code}. Check the code.`);
    else if (status !== 'on') fail('Couldn\'t connect. Are you online?');
  });
  return peer;
}

export async function host() {
  disconnect(true);
  status = 'hosting';
  code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
  changed();
  const p = await newPeer(PREFIX + code);
  p?.on('connection', c => (conn ? c.close() : attach(c, true)));
}

export async function join(c) {
  disconnect(true);
  status = 'joining';
  code = c.trim().toUpperCase();
  changed();
  const mine = ++attempt;
  const p = await newPeer();
  p?.on('open', () => attach(p.connect(PREFIX + code, { reliable: true, serialization: 'json' }), false));
  // Some networks block direct connections between phones; don't wait forever.
  setTimeout(() => { if (attempt === mine && status === 'joining') fail('Couldn\'t reach your friend\'s phone.'); }, 15000);
}

function attach(c, isHost) {
  c.on('open', () => {
    conn = c;
    status = 'on';
    myPick = isHost;
    changed();
    toast(myPick ? 'Connected. Your pick first.' : 'Connected. Your friend picks first.');
  });
  c.on('data', receive);
  c.on('close', () => { if (conn === c) fail('Your friend disconnected.'); });
}

function fail(msg) {
  disconnect(true);
  toast(msg, 4000);
}

export function disconnect(quiet) {
  const p = peer, c = conn;
  peer = conn = pending = race = null;
  playing = false;
  attempt++;
  status = 'off';
  c?.close(); // tells the friend now; destroy alone can take a while to notice
  p?.destroy();
  if (!quiet) toast('Disconnected');
  showBanner(null);
  changed();
}

const send = msg => conn?.open && conn.send(msg);

// --- Racing ---

function receive(msg) {
  if (msg.t === 'race') {
    pending = msg;
    myPick = true; // they picked, so the next one is yours
    changed();
    showBanner(`Your friend picked ${describe(msg.game, msg.level)}`,
      h('a', { class: 'btn small', href: `#/game/${msg.game}/play?race=${msg.id}` }, 'Play'));
  } else if (msg.t === 'done' && race?.id === msg.id) {
    race.theirs = msg.s;
    showResult();
  } else if (msg.t === 'out' && race?.id === msg.id) {
    race.out = true;
    showResult();
  }
}

export function take(game, query) {
  if (!pending || pending.game !== game || query.get('race') !== pending.id) return null;
  race = { id: pending.id, game };
  playing = true;
  const level = pending.level;
  pending = null;
  showBanner(null);
  return level;
}

export function share(game, snapshot) {
  if (status !== 'on' || !myPick) return;
  const id = Date.now().toString(36);
  race = { id, game };
  playing = true;
  myPick = false;
  send({ t: 'race', id, game, level: JSON.parse(JSON.stringify(snapshot)) });
  changed();
  toast('Sent to your friend. Race!');
}

export function finish(game, seconds) {
  if (!playing || race.game !== game || race.mine != null) return;
  race.mine = seconds;
  send({ t: 'done', id: race.id, s: seconds });
  showResult();
}

// Called on every screen change: leaving a race level unfinished means giving up on it.
export function leave() {
  if (playing && race.mine == null) {
    send({ t: 'out', id: race.id });
    race = null; // given up: nothing more to show for it
    showBanner(null);
  }
  playing = false;
}

function showResult() {
  const { mine, theirs, out } = race;
  if (mine == null) {
    if (out) toast('Your friend gave up on this one.', 3000);
    else toast(`Your friend finished in ${fmtTime(theirs)}`, 3000);
    return;
  }
  const next = myPick ? 'Your pick next.' : 'Your friend picks next.';
  if (out) return showBanner(`Your friend gave up. You win! ${next}`);
  if (theirs == null) return showBanner(`You: ${fmtTime(mine)}. Waiting for your friend…`);
  const verdict = mine < theirs ? 'You win!' : mine > theirs ? 'Your friend wins.' : 'A tie!';
  showBanner(`You ${fmtTime(mine)} · Friend ${fmtTime(theirs)}. ${verdict} ${next}`);
}

// A slim bar along the bottom for invites and results. Pass null to hide it.
function showBanner(text, action) {
  let el = document.getElementById('race');
  if (!text) return el?.remove();
  if (!el) document.body.append(el = h('div', { id: 'race', role: 'status' }));
  el.replaceChildren(...[h('span', {}, text), action, h('button', { class: 'race-x', 'aria-label': 'Close', onclick: () => el.remove() }, '✕')].filter(Boolean));
}

// --- Screens ---

// One quiet line on the home screen while connected.
export function homeLine() {
  const el = h('p', { class: 'muted center race-line' });
  const draw = () => {
    if (!el.isConnected && el.dataset.drawn) return false;
    el.dataset.drawn = '1';
    el.hidden = status !== 'on';
    el.textContent = `Racing a friend · ${myPick ? 'your pick' : 'their pick'}`;
  };
  draw();
  onChange(draw);
  return el;
}

// The Settings card.
export function settingsCard() {
  const card = h('section', { class: 'card' });
  const draw = () => {
    if (!card.isConnected && card.dataset.drawn) return false;
    card.dataset.drawn = '1';
    const input = h('input', { class: 'race-code', maxlength: '4', placeholder: 'Code', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': 'Friend\'s code' });
    const body = {
      off: [
        h('p', { class: 'muted' }, 'Play the same level on two phones and compare times. You take turns picking the game. Both phones need to be online.'),
        h('div', { class: 'row' }, h('span', {}, 'Start a race'), h('button', { class: 'btn small', onclick: () => host() }, 'Host')),
        h('div', { class: 'row' }, input, h('button', { class: 'btn small', onclick: () => input.value.trim().length === 4 && join(input.value) }, 'Join')),
      ],
      hosting: [
        h('p', { class: 'muted' }, 'On your friend\'s phone, open Settings and join with this code.'),
        h('p', { class: 'race-big' }, code),
        h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Waiting…'), h('button', { class: 'btn small', onclick: () => disconnect(true) }, 'Cancel')),
      ],
      joining: [
        h('div', { class: 'row' }, h('span', { class: 'muted' }, `Joining ${code}…`), h('button', { class: 'btn small', onclick: () => disconnect(true) }, 'Cancel')),
      ],
      on: [
        h('p', { class: 'muted' }, myPick
          ? 'Connected. It\'s your pick: start any puzzle and your friend gets the same level.'
          : 'Connected. Your friend is picking the next level.'),
        h('div', { class: 'row' }, h('span', {}, `Code ${code}`), h('button', { class: 'btn small', onclick: () => disconnect() }, 'Disconnect')),
      ],
    }[status];
    card.replaceChildren(h('h2', {}, 'Race a friend'), ...body);
  };
  draw();
  onChange(draw);
  return card;
}
