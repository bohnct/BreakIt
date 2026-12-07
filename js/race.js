// Race a friend: two phones play the same level and compare times. Connect from Settings: one
// phone hosts and shows a code, the other types it in. Picks alternate, host first.
//
// Messages go through ntfy.sh, a free public message server: no account, and no direct link
// between the phones, which cell networks usually block. Each code is a topic there. ntfy.sh
// keeps messages for 12 hours, so a phone that sleeps or reloads catches up where it left off.
//
// Each puzzle board makes three calls:
//   race.take(id, query)     on mount: the friend's level (a save object), or null
//   race.share(id, snapshot) when a new level starts: sent to the friend if it's your pick
//   race.finish(id, seconds) on a win
// The level travels as the game's own save object, so the friend's board simply resumes it.
import { games } from './games.js';
import { h, toast, fmtTime } from './ui.js';
import { load, save } from './storage.js';

const SERVER = 'https://ntfy.sh/';
const PREFIX = 'breakit-race-v1-';
const KEY = 'race.link';
const PART = 1800; // characters per message part; ntfy.sh turns bodies over 4 KB into files
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L or O to mix up with numbers
const randomCode = (n, abc) => Array.from({ length: n }, () => abc[Math.floor(Math.random() * abc.length)]).join('');

// Kept in storage while hosting or connected, so a reload carries on.
let status = 'off'; // off | hosting | joining | on
let code = '', me = '', friend = null, isHost = false, myPick = false;
let since = 0, lastId = null; // where to pick up the message stream
let seen = []; // recent message ids: a reconnect can send some again, so skip repeats
let pending = null; // a level the friend picked, waiting for you to tap Play
let tally = { me: 0, them: 0 }; // races won this session
// Only in memory:
let race = null;    // the latest race: { id, game, mine, theirs, counted }; a time is seconds or 'out'
let card = null;    // its part of the win card, while on screen
let playing = false; // its level is on screen now
let es = null, retry = 0, attempt = 0;
const parts = {};
const listeners = new Set();

export const getStatus = () => ({ status, code, myPick });
// fn is dropped once it returns false, so a screen can unsubscribe when it's gone.
export function onChange(fn) { listeners.add(fn); }
function changed() {
  save(KEY, status === 'hosting' || status === 'on' ? { status, code, me, friend, isHost, myPick, since, lastId, seen, pending, tally } : null);
  listeners.forEach(fn => { if (fn() === false) listeners.delete(fn); });
}

const title = id => games.find(g => g.id === id)?.title ?? 'a game';
const cap = s => s[0].toUpperCase() + s.slice(1);
function describe(game, snap) {
  const d = snap.opts?.difficulty ?? snap.difficulty;
  return typeof d === 'string' ? `${title(game)} · ${cap(d)}` : title(game);
}

// --- Connecting ---

// Follow the code's topic. On a reconnect, ask for everything after the last message seen.
function listen() {
  es?.close();
  clearTimeout(retry);
  if (status === 'off') return;
  es = new EventSource(`${SERVER}${PREFIX}${code}/sse?since=${lastId || since}`);
  es.onopen = () => { if (status === 'joining') post({ t: 'hello' }); };
  es.onmessage = e => {
    let m, msg;
    try { m = JSON.parse(e.data); msg = JSON.parse(m.message); } catch { return; }
    if (m.event !== 'message' || seen.includes(m.id)) return;
    seen = [...seen.slice(-199), m.id];
    lastId = m.id;
    handle(msg);
    changed();
  };
  es.onerror = () => { es.close(); retry = setTimeout(listen, 3000); };
}
// Phones drop the stream while the app is in the background; pick it up again on return.
document.addEventListener('visibilitychange', () => { if (!document.hidden && status !== 'off') listen(); });

async function post(msg) {
  const text = JSON.stringify({ ...msg, from: me });
  // Long messages (big levels) go in parts, put back together on arrival.
  const chunks = [];
  for (let i = 0; i < text.length; i += PART) chunks.push(text.slice(i, i + PART));
  const k = randomCode(6, LETTERS);
  const bodies = chunks.length === 1 ? [text] : chunks.map((c, i) => JSON.stringify({ t: 'part', from: me, k, i, n: chunks.length, c }));
  try {
    for (const body of bodies) {
      const res = await fetch(SERVER + PREFIX + code, { method: 'POST', body });
      if (!res.ok) throw new Error(res.status);
    }
  } catch {
    toast('Couldn\'t reach your friend. Check your signal.', 4000);
  }
}

function handle(m) {
  if (m.from === me || (m.to && m.to !== me)) return;
  if (m.t === 'part') {
    const got = parts[m.k] ??= [];
    got[m.i] = m.c;
    if (got.filter(c => c != null).length < m.n) return;
    delete parts[m.k];
    try { return handle(JSON.parse(got.join(''))); } catch { return; }
  }
  if (m.t === 'hello' && isHost && status === 'hosting') {
    friend = m.from;
    post({ t: 'welcome', to: friend });
    return connected();
  }
  if (m.t === 'welcome' && status === 'joining') {
    friend = m.from;
    return connected();
  }
  if (status !== 'on' || m.from !== friend) return;
  if (m.t === 'bye') fail('Your friend disconnected.');
  else receive(m);
}

function connected() {
  status = 'on';
  myPick = isHost;
  toast(myPick ? 'Connected. Your pick first.' : 'Connected. Your friend picks first.');
}

function begin(asHost, c) {
  disconnect(true);
  isHost = asHost;
  code = c;
  me = randomCode(10, 'abcdefghijkmnpqrstuvwxyz23456789');
  since = Math.floor(Date.now() / 1000) - 30; // a little slack for a phone clock that runs fast
  status = asHost ? 'hosting' : 'joining';
  tally = { me: 0, them: 0 };
  changed();
  listen();
}

export function host() { begin(true, randomCode(4, LETTERS)); }

export function join(c) {
  begin(false, c.trim().toUpperCase());
  const mine = ++attempt;
  setTimeout(() => { if (attempt === mine && status === 'joining') fail(`No one is hosting ${code} right now. Check the code.`); }, 20000);
}

function fail(msg) {
  disconnect(true);
  toast(msg, 4000);
}

export function disconnect(quiet) {
  if (status === 'on') post({ t: 'bye', to: friend });
  es?.close();
  clearTimeout(retry);
  es = friend = pending = race = card = lastId = null;
  seen = [];
  playing = false;
  attempt++;
  status = 'off';
  if (!quiet) toast('Disconnected');
  showBanner(null);
  changed();
}

const send = msg => status === 'on' && post({ ...msg, to: friend });

// --- Racing ---

function receive(msg) {
  if (msg.t === 'race') {
    pending = msg;
    myPick = true; // they picked, so the next one is yours
    invite();
  } else if ((msg.t === 'done' || msg.t === 'out') && race?.id === msg.id) {
    race.theirs = msg.t === 'out' ? 'out' : msg.s;
    update();
  }
}

export function take(game, query) {
  if (!pending || pending.game !== game || query.get('race') !== pending.id) return null;
  race = { id: pending.id, game };
  playing = true;
  const level = pending.level;
  pending = null;
  showBanner(null);
  changed();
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

// On a win: returns the race part of the win card (or null if this level isn't a race).
export function finish(game, seconds) {
  if (!playing || race.game !== game || race.mine != null) return null;
  race.mine = seconds;
  send({ t: 'done', id: race.id, s: seconds });
  card = h('div', { class: 'race-result' });
  update();
  return card;
}

// Called on every screen change: leaving a race level unfinished means giving up on it.
export function leave() {
  if (playing && race.mine == null) {
    race.mine = 'out';
    send({ t: 'out', id: race.id });
    update();
  }
  playing = false;
  card = null;
}

function invite() {
  showBanner(`Your friend picked ${describe(pending.game, pending.level)}`,
    h('a', { class: 'btn small', href: `#/game/${pending.game}/play?race=${pending.id}` }, 'Play'));
}

// 'me', 'them', 'tie' or 'none' once both sides are in; null before.
function winner() {
  const { mine, theirs } = race;
  if (mine == null || theirs == null) return null;
  if (mine === 'out') return theirs === 'out' ? 'none' : 'them';
  if (theirs === 'out') return 'me';
  return mine < theirs ? 'me' : mine > theirs ? 'them' : 'tie';
}
const VERDICT = { me: 'You win!', them: 'Your friend wins', tie: 'A tie!', none: 'No winner' };
const score = () => `Session: you ${tally.me} · friend ${tally.them}`;

function update() {
  const w = winner();
  if (w && !race.counted) {
    race.counted = true;
    if (w === 'me') tally.me++;
    if (w === 'them') tally.them++;
    changed();
  }
  if (card) return drawCard(w);
  // Not on the win card: short notices only.
  const { mine, theirs } = race;
  if (mine == null) toast(theirs === 'out' ? 'Your friend gave up on this one.' : `Your friend finished in ${fmtTime(theirs)}`, 3000);
  else if (w && mine !== 'out') toast(`${VERDICT[w]} ${score()}`, 4000);
  else if (w && theirs !== 'out') toast(`Your friend finished in ${fmtTime(theirs)}. ${score()}`, 4000);
}

function drawCard(w) {
  const time = t => (t === 'out' ? 'gave up' : t == null ? 'still playing…' : fmtTime(t));
  const row = (who, t, won) => h('div', { class: 'race-row' + (won ? ' won' : '') }, h('span', {}, who), h('span', {}, time(t)));
  card.replaceChildren(
    h('p', { class: 'race-verdict' }, w ? VERDICT[w] : 'Waiting for your friend…'),
    row('You', race.mine, w === 'me'),
    row('Friend', race.theirs, w === 'them'),
    h('p', { class: 'muted race-score' }, score()),
    h('p', { class: 'muted' }, myPick ? 'Your pick next.' : 'Your friend picks next.'));
}

// A slim bar along the bottom for invites. Pass null to hide it.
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
    el.textContent = `Racing a friend · ${myPick ? 'your pick' : 'their pick'} · you ${tally.me}, friend ${tally.them}`;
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

// Carry on after a reload (an app update, or the phone closing the app in the background).
const kept = load(KEY, null);
if (kept) {
  ({ status, code, me, friend, isHost, myPick, since, lastId, pending } = kept);
  seen = kept.seen || [];
  tally = kept.tally || tally;
  listen();
  if (pending) invite();
}
