// Game registry. To add a game: create games/<id>/index.js exporting mount(el, parts, query)
// (optionally returning { unmount }) and add an entry here.

export const games = [
  {
    id: 'pans',
    title: 'Carter, Stop Hiding My Stuff!',
    blurb: 'Find every frying pan',
    statsKey: 'games.pans.stats',
    load: () => import('../games/pans/index.js'),
  },
  {
    id: 'blocks',
    title: 'Kelsey Blocked Me In Again!',
    blurb: 'Drive your car out of the jam',
    statsKey: 'games.blocks.cars.stats',
    load: () => import('../games/blocks/index.js'),
  },
  {
    id: 'mahjong',
    title: 'Folding Laundry',
    blurb: 'Pair up the clothes, clear the pile',
    statsKey: 'games.mahjong.stats',
    load: () => import('../games/mahjong/index.js'),
  },
  {
    id: 'links',
    title: 'Colour Links',
    blurb: 'Join the colours, fill every square',
    statsKey: 'games.links.stats',
    load: () => import('../games/links/index.js'),
  },
  {
    id: 'solitaire',
    title: 'Babas Game',
    blurb: 'Classic solitaire',
    statsKey: 'games.solitaire.stats',
    load: () => import('../games/solitaire/index.js'),
  },
  {
    id: 'hola',
    title: 'Gedos Game',
    blurb: 'Hola, with sevens wild',
    statsKey: 'games.hola.stats',
    load: () => import('../games/hola/index.js'),
  },
  {
    id: 'loop',
    title: 'Cleaning Up',
    blurb: 'Sort the cubes before the track jams',
    statsKey: 'games.loop.stats',
    load: () => import('../games/loop/index.js'),
  },
  {
    id: 'balance',
    title: 'Balance Priorities',
    blurb: 'Level the scale with every block',
    statsKey: 'games.balance.stats',
    load: () => import('../games/balance/index.js'),
  },
  {
    id: 'mines',
    title: 'No-Guess Mines',
    blurb: 'Find every mine by logic alone',
    statsKey: 'games.mines.stats',
    load: () => import('../games/mines/index.js'),
  },
  {
    id: 'pipes',
    title: 'Watering the Garden',
    blurb: 'Turn the pipes, water every plant',
    statsKey: 'games.pipes.stats',
    load: () => import('../games/pipes/index.js'),
  },
  {
    id: 'chain',
    title: 'Word Chain',
    blurb: 'Change one letter at a time',
    statsKey: 'games.chain.stats',
    load: () => import('../games/chain/index.js'),
  },
  {
    id: 'fleet',
    title: 'Sink the Fleet',
    blurb: 'Find and sink the hidden ships',
    statsKey: 'games.fleet.stats',
    load: () => import('../games/fleet/index.js'),
  },
];

export const getGame = id => games.find(g => g.id === id);
