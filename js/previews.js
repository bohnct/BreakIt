// Small still scenes of each game, shown at the top of its menu. Drawn in the games' own
// colours; outlines use currentColor so they follow the Night/Day theme.
import { h } from './ui.js';
import { VIVID } from './colours.js';

const [red, yellow, teal, purple, sky, orange, blue, green, pink] = VIVID;
const P = { red, yellow, teal, purple, sky, orange, blue, green, pink };
// Babas Game's suits keep their own two colours (see css/app.css).
const SUITS = { red: '#f94144', blue: '#577590' };

const panIcon = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s / 24})"><circle cx="9.5" cy="14" r="7" fill="#000"/><path d="M14.8 8.7 21 2.5" stroke="#000" stroke-width="2.8" stroke-linecap="round"/></g>`;

function pans() {
  const map = ['01122', '01332', '44332', '55366', '55566'];
  const cols = [P.red, P.purple, P.yellow, P.green, P.teal, P.blue, P.orange];
  const size = 12, gap = 1.6, x0 = 50, y0 = 4;
  let out = `<rect x="${x0 - 3}" y="${y0 - 3}" width="${5 * (size + gap) + 4.4}" height="${5 * (size + gap) + 4.4}" rx="6" fill="none" stroke="currentColor" stroke-width="1.2"/>`;
  map.forEach((row, r) => [...row].forEach((g, c) => {
    out += `<rect x="${x0 + c * (size + gap)}" y="${y0 + r * (size + gap)}" width="${size}" height="${size}" rx="3" fill="${cols[+g]}"/>`;
  }));
  out += panIcon(x0 + 0.3, y0 + 0.5, 11) + panIcon(x0 + 2 * (size + gap) + 0.3, y0 + 3 * (size + gap) + 0.5, 11);
  return out;
}

function blocks() {
  // A jammed car park: your red car on the exit row, a truck and cars in its way.
  // Each vehicle gets a dark windscreen at its front end, like the game's.
  const veh = (x, y, w, hh, c) => {
    const horiz = w > hh, glass = horiz
      ? `<rect x="${x + w - 5.2}" y="${y + 2.6}" width="2" height="${hh - 5.2}" rx=".6" fill="#000" fill-opacity=".38"/>`
      : `<rect x="${x + 2.6}" y="${y + hh - 5.2}" width="${w - 5.2}" height="2" rx=".6" fill="#000" fill-opacity=".38"/>`;
    return `<rect x="${x + 0.8}" y="${y + 0.8}" width="${w - 1.6}" height="${hh - 1.6}" rx="2.4" fill="${c}"/>${glass}`;
  };
  const u = 10, x0 = 50, y0 = 4, r = x0 + 6 * u + 2;
  // Walls all round, with a gap on the right level with the red car.
  return `<path d="M${r} ${y0 + 2 * u} V${y0 - 2} H${x0 - 2} V${y0 + 6 * u + 2} H${r} V${y0 + 3 * u}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M${r + 4} ${y0 + 2 * u + 3} l3 2 -3 2" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>
    ${veh(x0, y0 + 2 * u, 2 * u, u, P.red)}
    <rect x="${x0 + 0.8}" y="${y0 + 2 * u + 0.8}" width="${2 * u - 1.6}" height="${u - 1.6}" rx="2.4" fill="none" stroke="currentColor" stroke-width="1"/>
    <path d="M${x0 + 3} ${y0 + 2 * u + 4.2} H${x0 + 13} M${x0 + 3} ${y0 + 2 * u + 5.8} H${x0 + 13}" stroke="#fff" stroke-width=".9"/>
    ${veh(x0 + 3 * u, y0 + u, u, 3 * u, P.blue)}
    ${veh(x0 + 5 * u, y0 + u, u, 2 * u, P.yellow)}
    ${veh(x0 + 2 * u, y0, 3 * u, u, P.green)}
    ${veh(x0, y0 + 3 * u, u, 2 * u, P.teal)}
    ${veh(x0 + 1 * u, y0 + 4 * u, 3 * u, u, P.purple)}
    ${veh(x0 + 4 * u, y0 + 3 * u, u, 3 * u, P.yellow)}
    ${veh(x0 + 2 * u, y0 + u, u, 2 * u, P.green)}
    ${veh(x0, y0 + u, 2 * u, u, P.blue)}
    ${veh(x0, y0 + 5 * u, 2 * u, u, P.green)}
    ${veh(x0 + 5 * u, y0 + 4 * u, u, 2 * u, P.sky)}`;
}

function mahjong() {
  // A small stack of ivory tiles with clothing on them (same shapes as the game), the top one picked.
  const cloth = d => c => `<path transform="scale(.6) translate(-12 -12)" d="${d}" fill="${c}" stroke="${c}" stroke-linejoin="round"/>`;
  const sym = {
    dot: cloth('M8.5 3.5Q12 6.5 15.5 3.5L21 6.8 19 10.8 16.8 9.8V20.5H7.2V9.8L5 10.8 3 6.8Z'),
    square: cloth('M8 2.5H14V12.5L19.2 16Q21.3 17.7 19.8 19.8L18.6 21Q17 22.3 15.2 21.1L9 16.4Q8 15.6 8 14.3Z'),
    diamond: cloth('M3 6.5H21V9.5Q17.2 11 14.8 17.5H9.2Q6.8 11 3 9.5Z'),
    ring: cloth('M6 3H18L19.5 21H14.3L12 10 9.7 21H4.5Z'),
  };
  const tile = (x, y, s, c, sel = false) => `<g transform="translate(${x} ${y})"><rect x="-9" y="-11.5" width="18" height="23" rx="3.5" fill="#efe9dc" stroke="${sel ? 'currentColor' : 'none'}" stroke-width="1.6"/><rect x="-9" y="-11.5" width="18" height="23" rx="3.5" fill="none" stroke="#9c9481" stroke-width=".6"/>${sym[s](c)}</g>`;
  return [
    tile(44, 44, 'dot', P.red), tile(64, 44, 'square', P.sky), tile(84, 44, 'ring', P.teal), tile(104, 44, 'diamond', P.purple), tile(124, 44, 'dot', P.yellow),
    tile(61, 39, 'diamond', P.purple), tile(81, 39, 'square', P.red), tile(101, 39, 'ring', P.teal),
    tile(78, 34, 'dot', P.red, true),
  ].join('');
}

function links() {
  // A small finished board: every pair joined, every square covered.
  const u = 12.4, x0 = 49, y0 = 3, at = k => k * u + u / 2;
  const cs = VIVID.slice(0, 6);
  const routes = [[[0, 0], [0, 4]], [[1, 0], [4, 0]], [[1, 1], [1, 4]], [[2, 1], [2, 4], [4, 4]], [[3, 1], [3, 3]], [[4, 1], [4, 3]]];
  let out = '';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) out += `<rect x="${x0 + c * u + 0.6}" y="${y0 + r * u + 0.6}" width="${u - 1.2}" height="${u - 1.2}" rx="2.4" fill="var(--tile)"/>`;
  routes.forEach((pts, k) => {
    out += `<polyline points="${pts.map(([r, c]) => `${x0 + at(c)},${y0 + at(r)}`).join(' ')}" fill="none" stroke="${cs[k]}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    for (const [r, c] of [pts[0], pts[pts.length - 1]]) out += `<circle cx="${x0 + at(c)}" cy="${y0 + at(r)}" r="4.3" fill="${cs[k]}"/>`;
  });
  return out;
}

// Card colours match the card games: red suits red, black suits blue.
const SUIT_FILL = { '♠': SUITS.blue, '♥': SUITS.red, '♦': SUITS.red, '♣': SUITS.blue };
const card = (x, y, rot, [r, s]) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-13" y="-18" width="26" height="36" rx="3.5" fill="${SUIT_FILL[s]}"/><text x="-9.5" y="-8" font-size="8" font-weight="700" fill="#000">${r}</text><text x="0" y="8" font-size="13" text-anchor="middle" fill="#000">${s}︎</text></g>`;
const back = (x, y, rot) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-13" y="-18" width="26" height="36" rx="3.5" fill="var(--tile)" stroke="var(--line)"/><rect x="-9.5" y="-14.5" width="19" height="29" rx="2" fill="none" stroke="currentColor" stroke-opacity=".3"/></g>`;

function solitaire() {
  return back(40, 36, 0) + card(68, 38, -10, ['A', '♠']) + card(84, 34, 0, ['K', '♥']) + card(100, 38, 10, ['7', '♦']);
}

function hola() {
  return card(56, 36, -14, ['7', '♣']) + card(72, 32, -4, ['7', '♥']) + card(88, 32, 6, ['10', '♠']) + card(104, 36, 16, ['A', '♦']);
}

function loop() {
  // A track loop with a cube riding it, and trucks of mixed cubes parked around it.
  const path = 'M50 20 H110 V50 H86 V40 H50Z';
  const cube = (x, y, c) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" rx="1.8" fill="${c}"/>`;
  const truck = (x, y, horiz, cs) => {
    const w = horiz ? cs.length * 9 + 3 : 12, hh = horiz ? 12 : cs.length * 9 + 3;
    return `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="3" fill="var(--bg)" stroke="currentColor" stroke-width="1"/>` +
      cs.map((c, k) => cube(horiz ? x + 6 + k * 9 : x + 6, horiz ? y + 6 : y + 6 + k * 9, c)).join('');
  };
  return `<path d="${path}" fill="none" stroke="var(--tile)" stroke-width="8" stroke-linejoin="round"/>
    <path d="${path}" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="1" stroke-linejoin="round"/>
    ${cube(80, 20, P.red)}${cube(110, 36, P.sky)}
    ${truck(64, 0, true, [P.sky, P.yellow, P.red])}${truck(116, 26, true, [P.yellow, P.yellow])}
    ${truck(32, 24, true, [P.red, P.sky].reverse())}${truck(60, 46, false, [P.yellow, P.red])}`;
}

function balance() {
  // A scale tipped toward its heavier side, with a block waiting beside it.
  const sq = (x, y, c) => `<rect x="${x}" y="${y}" width="8" height="8" rx="2" fill="${c}"/>`;
  return `<polygon points="80,46 73,58 87,58" fill="currentColor"/>
    <g transform="rotate(-6 80 45)">
      <rect x="38" y="43" width="84" height="3.5" rx="1.75" fill="currentColor"/>
      ${sq(41, 25, P.red)}${sq(41, 34, P.red)}${sq(50, 34, P.red)}
      ${sq(66, 34, P.yellow)}
      ${sq(103, 25, P.teal)}${sq(103, 34, P.teal)}
    </g>
    ${sq(130, 42, P.blue)}${sq(130, 51, P.blue)}${sq(139, 51, P.blue)}${sq(139, 42, P.blue)}`;
}

function mines() {
  // A corner of a board part-way through: open numbers, slate hidden squares, one flag.
  const rows = ['0012HH', '0124FH', '01HHHH', '12HHHH', 'HHHHHH'];
  const nums = { 1: '#90be6d', 2: '#f9c74f', 3: '#f8961e', 4: '#f94144' };
  const u = 12.4, x0 = 43, y0 = 3;
  let out = '';
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    const x = x0 + c * u, y = y0 + r * u;
    if (ch === '0') return;
    const fill = ch === 'H' || ch === 'F' ? '#577590' : nums[ch];
    out += `<rect x="${x + 0.6}" y="${y + 0.6}" width="${u - 1.2}" height="${u - 1.2}" rx="2.4" fill="${fill}"/>`;
    if (nums[ch]) out += `<text x="${x + u / 2}" y="${y + u / 2 + 3.2}" font-size="8.5" font-weight="700" text-anchor="middle" fill="#000">${ch}</text>`;
    if (ch === 'F') out += `<path d="M${x + 4} ${y + 2.6}v7.4" stroke="#000" stroke-width="1.1" stroke-linecap="round"/><path d="M${x + 4.5} ${y + 3}h4.6l-1.4 1.8 1.4 1.8h-4.6z" fill="#f94144"/>`;
  }));
  return out;
}

function pipes() {
  // A small garden part-way through: water from the tap fills the pipes that meet, and the
  // flowers it reaches bloom. A few pipes are still turned the wrong way, so the rest stay dry.
  const u = 14, x0 = 31, y0 = 7, W = '#277da1', R = 4, C = 7;
  // Masks: 1 up, 2 right, 4 down, 8 left.
  const g = [[4, 6, 10, 14, 10, 9, 4], [5, 1, 6, 11, 12, 7, 9], [3, 10, 13, 3, 9, 5, 4], [2, 10, 9, 1, 2, 7, 9]];
  const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1], src = [1, 3];
  const wet = new Set([src.join()]), queue = [src];
  while (queue.length) {
    const [r, c] = queue.pop();
    for (let d = 0; d < 4; d++) {
      const rr = r + DR[d], cc = c + DC[d];
      if (!(g[r][c] >> d & 1) || rr < 0 || rr >= R || cc < 0 || cc >= C || !(g[rr][cc] >> (d ^ 2) & 1) || wet.has(`${rr},${cc}`)) continue;
      wet.add(`${rr},${cc}`); queue.push([rr, cc]);
    }
  }
  const petals = ['#f94144', '#f3722c', '#f9c74f', '#43aa8b'];
  let tiles = '', pipes = '', plants = '';
  g.forEach((row, r) => row.forEach((m, c) => {
    const cx = x0 + c * u + u / 2, cy = y0 + r * u + u / 2, on = wet.has(`${r},${c}`), col = on ? W : 'var(--muted)';
    tiles += `<rect x="${x0 + c * u + 0.7}" y="${y0 + r * u + 0.7}" width="${u - 1.4}" height="${u - 1.4}" rx="2.4" fill="var(--tile)"/>`;
    let d = '';
    for (let k = 0; k < 4; k++) if (m >> k & 1) d += `M${cx} ${cy}L${cx + DC[k] * u / 2} ${cy + DR[k] * u / 2}`;
    pipes += `<path d="${d}" stroke="${col}" stroke-width="3.4"/><circle cx="${cx}" cy="${cy}" r="1.7" fill="${col}"/>`;
    if ([1, 2, 4, 8].includes(m)) {
      // Same flat look as the game: a green bud, or a five-petal flower once watered.
      plants += on
        ? [0, 1, 2, 3, 4].map(k => `<circle cx="${(cx + Math.cos(k * 1.2566 - 1.5708) * 1.7).toFixed(2)}" cy="${(cy + Math.sin(k * 1.2566 - 1.5708) * 1.7).toFixed(2)}" r="1.4" fill="${petals[(r + c) % 4]}"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="1" fill="#f8961e"/>`
        : `<circle cx="${cx}" cy="${cy}" r="1.8" fill="#90be6d"/>`;
    }
  }));
  const tx = x0 + src[1] * u + u / 2, ty = y0 + src[0] * u + u / 2;
  return tiles + pipes + plants + `<circle cx="${tx}" cy="${ty}" r="3.4" fill="${W}" stroke="currentColor" stroke-width=".7"/>`;
}

function chain() {
  // A short ladder, COLD to WARM, with the letter each step changed coloured in.
  const words = ['cold', 'cord', 'word', 'ward', 'warm'], cols = [null, P.teal, P.yellow, P.sky, P.orange];
  const u = 12.4, x0 = 55, y0 = 3;
  let out = '';
  words.forEach((w, r) => [...w].forEach((ch, c) => {
    const x = x0 + c * (u + 1.6), y = y0 + r * (u + 0.6);
    const changed = r > 0 && words[r - 1][c] !== ch, fixed = r === 0 || r === words.length - 1;
    out += `<rect x="${x}" y="${y}" width="${u}" height="${u - 0.8}" rx="2.4" fill="${changed ? cols[r] : fixed ? 'var(--tile)' : 'none'}" stroke="${changed ? 'none' : 'currentColor'}" stroke-opacity=".35" stroke-width=".8"/>`;
    out += `<text x="${x + u / 2}" y="${y + u / 2 + 2.6}" font-size="7.5" font-weight="700" text-anchor="middle" fill="${changed ? '#000' : 'currentColor'}">${ch.toUpperCase()}</text>`;
  }));
  return out;
}

function fleet() {
  // A corner of enemy waters mid-battle: misses, a ship being hit, and one sunk (a hollow outline).
  const map = ['........', 'm..m.SSS', '.....m..', '.m.HH...', '......m.'];
  const u = 11.6, x0 = 34, y0 = 4;
  let out = '';
  map.forEach((row, r) => [...row].forEach((ch, c) => {
    const x = x0 + c * u, y = y0 + r * u;
    if (ch !== 'S') out += `<rect x="${x + 0.6}" y="${y + 0.6}" width="${u - 1.2}" height="${u - 1.2}" rx="2" fill="${ch === 'H' ? P.red : 'var(--tile)'}"/>`;
    if (ch === 'm') out += `<circle cx="${x + u / 2}" cy="${y + u / 2}" r="1.6" fill="currentColor" fill-opacity=".55"/>`;
    if (ch === 'H') out += `<path d="M${x + 3.6} ${y + 3.6}l4.4 4.4m0-4.4l-4.4 4.4" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>`;
  }));
  return out + `<rect x="${x0 + 5 * u + 0.6}" y="${y0 + u + 0.6}" width="${3 * u - 1.2}" height="${u - 1.2}" rx="3.4" fill="none" stroke="currentColor" stroke-width="1.2"/>`;
}

const SCENES = { pans, blocks, mahjong, links, solitaire, hola, loop, balance, mines, pipes, chain, fleet };

export function preview(id) {
  return h('div', { class: 'hero', 'aria-hidden': 'true', html: `<svg viewBox="0 0 160 70" class="hero-art">${SCENES[id]()}</svg>` });
}
