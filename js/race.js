// Race a friend: two phones play the same level and compare times. Connect from Settings: one
// phone hosts and shows a code, the other types it in. Picks alternate, host first.
//
// Messages go through two free public MQTT servers at once (HiveMQ and EMQX): no account, no
// daily limit, and no direct link between the phones, which cell networks usually block. Each
// code is a topic there. Every message goes to both servers, so one being down doesn't matter;
// each carries an id, so the copy that arrives second is skipped. The servers hold messages
// while a phone sleeps, so it catches up on return (see mqtt.js).
//
// Each puzzle board makes three calls:
//   race.take(id, query)     on mount: the friend's level (a save object), or null
//   race.share(id, snapshot) when a new level starts: sent to the friend if it's your pick
//   race.finish(id, seconds) on a win
// The level travels as the game's own save object, so the friend's board simply resumes it.
//
// Head-to-head games (Sink the Fleet) use the same picks, with a level marked vs: true. Their
// moves go through race.sendGame / race.onGame, and race.settle ends them with a winner.
import { games } from './games.js';
import { h, toast, fmtTime } from './ui.js';
import { load, save } from './storage.js';
import { connect } from './mqtt.js';

const SERVERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const TOPIC = 'breakit-race-v1/';
const KEY = 'race.link';
const PART = 16000; // characters per message part, well inside what the servers accept
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L or O to mix up with numbers
const randomCode = (n, abc) => Array.from({ length: n }, () => abc[Math.floor(Math.random() * abc.length)]).join('');

// Kept in storage while hosting or connected, so a reload carries on.
let status = 'off'; // off | hosting | joining | on
let code = '', me = '', friend = null, isHost = false, myPick = false;
let seen = []; // recent message ids: each comes from both servers, and may come again
let pending = null; // a level the friend picked, waiting for you to tap Play
let tally = { me: 0, them: 0 }; // races won this session
let inbox = []; // head-to-head moves that arrived with no game screen open to take them
// Only in memory:
let race = null;    // the latest race: { id, game, mine, theirs, counted }; a time is seconds or 'out'
let card = null;    // its part of the win card, while on screen
let playing = false; // its level is on screen now
let links = [], attempt = 0, reached = false, warned = 0;
const parts = {};
const listeners = new Set();

export const getStatus = () => ({ status, code, myPick });
// fn is dropped once it returns false, so a screen can unsubscribe when it's gone.
export function onChange(fn) { listeners.add(fn); }
function changed() {
  save(KEY, status === 'hosting' || status === 'on' ? { status, code, me, friend, isHost, myPick, seen, pending, tally, inbox } : null);
  listeners.forEach(fn => { if (fn() === false) listeners.delete(fn); });
}

const title = id => games.find(g => g.id === id)?.title ?? 'a game';
const cap = s => s[0].toUpperCase() + s.slice(1);
function describe(game, snap) {
  const d = snap.opts?.difficulty ?? snap.difficulty;
  return typeof d === 'string' ? `${title(game)} · ${cap(d)}` : title(game);
}

// --- Connecting ---

// Follow the code's topic on every server.
function listen() {
  links.forEach(l => l.close());
  links = status === 'off' ? [] : SERVERS.map(url => connect(url, `breakit-${me}`, TOPIC + code, arrive, () => {
    reached = true;
    if (status === 'joining') post({ t: 'hello' });
  }));
}
function arrive(text) {
  let msg;
  try { msg = JSON.parse(text); } catch { return; }
  if (!msg.mid || seen.includes(msg.mid)) return;
  seen = [...seen.slice(-199), msg.mid];
  handle(msg);
  changed();
}
// Phones drop the connection while the app is in the background; connect again on return.
document.addEventListener('visibilitychange', () => { if (!document.hidden) links.forEach(l => l.reconnect()); });

function post(msg) {
  const text = JSON.stringify({ ...msg, from: me });
  // Long messages (big levels) go in parts, put back together on arrival.
  const chunks = [];
  for (let i = 0; i < text.length; i += PART) chunks.push(text.slice(i, i + PART));
  const k = randomCode(6, LETTERS);
  const bodies = chunks.length === 1 ? [{ ...msg, from: me }] : chunks.map((c, i) => ({ t: 'part', from: me, k, i, n: chunks.length, c }));
  for (const body of bodies) {
    const out = JSON.stringify({ ...body, mid: randomCode(12, LETTERS) });
    links.forEach(l => l.send(out));
  }
  // Queued until a server is reached; say so if that takes a while.
  setTimeout(() => {
    if (status === 'off' || links.some(l => l.up()) || Date.now() - warned < 30000) return;
    warned = Date.now();
    toast('Can\'t reach the race server. Check your signal.', 4000);
  }, 10000);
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
  reached = false;
  status = asHost ? 'hosting' : 'joining';
  tally = { me: 0, them: 0 };
  changed();
  listen();
}

export function host() { begin(true, randomCode(4, LETTERS)); }

export function join(c) {
  begin(false, c.trim().toUpperCase());
  const mine = ++attempt;
  setTimeout(() => { if (attempt === mine && status === 'joining') fail(reached ? `No one is hosting ${code} right now. Check the code.` : 'Couldn\'t reach the race server. Check your signal.'); }, 20000);
}

function fail(msg) {
  disconnect(true);
  toast(msg, 4000);
}

export function disconnect(quiet) {
  if (status === 'on') post({ t: 'bye', to: friend });
  links.forEach(l => l.close());
  links = [];
  friend = pending = race = card = null;
  inbox = [];
  seen = [];
  playing = false;
  attempt++;
  status = 'off';
  if (!quiet) toast('Disconnected');
  closeInvite();
  changed();
}

const send = msg => status === 'on' && post({ ...msg, to: friend });

// --- Racing ---

function receive(msg) {
  if (msg.t === 'race') {
    pending = msg;
    myPick = true; // they picked, so the next one is yours
    invite();
  } else if (msg.t === 'game') {
    inbox.push(msg);
    if (gameFns.size) deliver();
    else toast(`Your friend made a move in ${title(msg.game)}.`, 3000);
  } else if ((msg.t === 'done' || msg.t === 'out') && race?.id === msg.id) {
    race.theirs = msg.t === 'out' ? 'out' : msg.s;
    update();
  }
}

export function take(game, query) {
  if (!pending || pending.game !== game || query.get('race') !== pending.id) return null;
  race = { id: pending.id, game, vs: !!pending.level.vs };
  playing = true;
  const level = pending.level;
  pending = null;
  closeInvite();
  changed();
  return level;
}

export function share(game, snapshot) {
  if (status !== 'on' || !myPick) return;
  const id = Date.now().toString(36);
  race = { id, game, vs: !!snapshot.vs };
  playing = true;
  myPick = false;
  send({ t: 'race', id, game, level: JSON.parse(JSON.stringify(snapshot)) });
  changed();
  toast(race.vs ? 'Sent to your friend. Battle!' : 'Sent to your friend. Race!');
}

// On a win: returns the race part of the win card, with its own buttons in place of the game's
// (or null if this level isn't a race). next is the link for another level of the same game.
export function finish(game, seconds, next) {
  if (!playing || race.game !== game || race.mine != null) return null;
  race.mine = seconds;
  race.next = next;
  send({ t: 'done', id: race.id, s: seconds });
  card = h('div', { class: 'race-result' });
  update();
  return card;
}

// Called on every screen change: leaving a race level unfinished means giving up on it.
export function leave() {
  // A head-to-head game is saved and carries on; only Give up ends it.
  if (playing && race.mine == null && !race.vs) {
    race.mine = 'out';
    send({ t: 'out', id: race.id });
    update();
  }
  playing = false;
  card = null;
}

const playHref = () => `#/game/${pending.game}/play?race=${pending.id}`;

// The friend's pick pops up in the middle of the screen. "Not now" keeps it on the home screen.
function invite() {
  closeInvite();
  if (card) drawCard(winner()); // a win card on screen swaps its waiting note for Play
  const close = () => closeInvite();
  // Ignores taps for a moment after popping up, so a tap meant for the game can't hit Play.
  const box = h('div', { id: 'race-invite', class: 'arming', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'race-invite-title' },
    h('div', { class: 'card' },
      h('h2', { id: 'race-invite-title' }, 'Your friend picked'),
      h('p', { class: 'race-pick' }, describe(pending.game, pending.level)),
      h('p', { class: 'muted' }, pending.level.vs ? 'Head to head: sink their fleet before they sink yours.' : 'Same level for both of you. Fastest time wins.'),
      h('div', { class: 'row-btns' },
        h('a', { class: 'btn big', href: playHref(), onclick: close }, 'Play'),
        h('button', { class: 'btn big ghost', onclick: close }, 'Not now'))));
  document.body.append(box);
  setTimeout(() => box.classList.remove('arming'), 700);
  changed();
}
function closeInvite() { document.getElementById('race-invite')?.remove(); }

// 'me', 'them', 'tie' or 'none' once both sides are in; null before.
function winner() {
  const { mine, theirs } = race;
  if (race.vs) return mine == null ? null : mine === 'won' ? 'me' : 'them';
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
  const time = t => (t === 'out' ? 'gave up' : t === 'won' || t === 'lost' ? t : t == null ? 'still playing…' : fmtTime(t));
  const row = (who, t, won) => h('div', { class: 'race-row' + (won ? ' won' : '') }, h('span', {}, who), h('span', {}, time(t)));
  const menu = label => h('a', { class: 'btn big ghost', href: '#/' }, label);
  // Only the player whose pick it is can start the next race. A friend's pick waiting comes
  // first: receiving it also makes the pick after it yours.
  const actions = pending
    ? [h('a', { class: 'btn big', href: playHref() }, 'Play your friend’s pick'), menu('Menu')]
    : myPick
      ? [h('a', { class: 'btn big', href: race.next }, 'Pick the next level'), menu('Choose another game')]
      : [h('p', { class: 'muted race-wait' }, 'Waiting for your friend to pick the next level…'), menu('Menu')];
  card.replaceChildren(
    h('p', { class: 'race-verdict' }, w ? VERDICT[w] : 'Waiting for your friend…'),
    row('You', race.mine, w === 'me'),
    row('Friend', race.theirs, w === 'them'),
    h('p', { class: 'muted race-score' }, score()),
    h('div', { class: 'row-btns' }, actions));
}

// --- Head to head ---

const gameFns = new Set();
function deliver() {
  const msgs = inbox;
  inbox = [];
  msgs.forEach(m => gameFns.forEach(fn => fn(m)));
  changed();
}
// A move for the friend's copy of this game. battle: the game's own id for this match.
export function sendGame(game, battle, msg) { send({ ...msg, t: 'game', game, battle }); }
// fn(msg) for each move from the friend, including ones that came while away. Returns a stop.
export function onGame(fn) {
  gameFns.add(fn);
  if (inbox.length) deliver();
  return () => gameFns.delete(fn);
}
export const isConnected = () => status === 'on';
export const isMyPick = () => status === 'on' && myPick;

// A head-to-head game is over: count it, and return the win card's race part (null if this
// screen didn't start the match, after a reload say; the tally still counts it).
export function settle(game, won, next) {
  if (!race || race.game !== game || !race.vs) {
    tally[won ? 'me' : 'them']++;
    changed();
    return null;
  }
  if (race.mine != null) return card;
  race.mine = won ? 'won' : 'lost';
  race.theirs = won ? 'lost' : 'won';
  race.next = next;
  card = h('div', { class: 'race-result' });
  update();
  return card;
}

// --- Screens ---

// One quiet line on the home screen while connected.
export function homeLine() {
  const el = h('p', { class: 'muted center race-line' });
  const draw = () => {
    if (!el.isConnected && el.dataset.drawn) return false;
    el.dataset.drawn = '1';
    el.hidden = status !== 'on';
    el.replaceChildren(`Racing a friend · ${myPick ? 'your pick' : 'their pick'} · you ${tally.me}, friend ${tally.them}`);
    if (pending) el.append(h('br'), h('a', { class: 'btn race-play', href: playHref() }, `Play ${describe(pending.game, pending.level)}`));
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
  ({ status, code, me, friend, isHost, myPick, pending } = kept);
  seen = kept.seen || [];
  inbox = kept.inbox || [];
  tally = kept.tally || tally;
  listen();
  if (pending) invite();
}
