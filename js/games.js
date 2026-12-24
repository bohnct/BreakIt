// Game registry. To add a game: create games/<id>/index.js exporting mount(el, parts, query)
// (optionally returning { unmount }) and add an entry here. saveKey is where its board keeps an
// unfinished game (resumed with play?resume=1).

export const games = [
  {
    id: 'pans',
    saveKey: 'games.pans.saved', // its unfinished game, for resuming after a reload
    title: 'Carter, Stop Hiding My Stuff!',
    blurb: 'Find every frying pan',
    statsKey: 'games.pans.stats',
    load: () => import('../games/pans/index.js'),
  },
  {
    id: 'blocks',
    saveKey: 'games.blocks.cars.saved', // its unfinished game, for resuming after a reload
    title: 'Kelsey Blocked Me In Again!',
    blurb: 'Drive your car out of the jam',
    statsKey: 'games.blocks.cars.stats',
    load: () => import('../games/blocks/index.js'),
  },
  {
    id: 'mahjong',
    saveKey: 'games.mahjong.saved', // its unfinished game, for resuming after a reload
    title: 'Folding Laundry',
    blurb: 'Pair up the clothes, clear the pile',
    statsKey: 'games.mahjong.stats',
    load: () => import('../games/mahjong/index.js'),
  },
  {
    id: 'links',
    saveKey: 'games.links.saved', // its unfinished game, for resuming after a reload
    title: 'Colour Links',
    blurb: 'Join the colours, fill every square',
    statsKey: 'games.links.stats',
    load: () => import('../games/links/index.js'),
  },
  {
    id: 'solitaire',
    saveKey: 'games.solitaire.saved', // its unfinished game, for resuming after a reload
    title: 'Babas Game',
    blurb: 'Classic solitaire',
    statsKey: 'games.solitaire.stats',
    load: () => import('../games/solitaire/index.js'),
  },
  {
    id: 'hola',
    saveKey: 'games.hola.saved', // its unfinished game, for resuming after a reload
    title: 'Gedos Game',
    blurb: 'Hola, with sevens wild',
    statsKey: 'games.hola.stats',
    load: () => import('../games/hola/index.js'),
  },
  {
    id: 'loop',
    saveKey: 'games.loop.saved', // its unfinished game, for resuming after a reload
    title: 'Cleaning Up',
    blurb: 'Sort the cubes before the track jams',
    statsKey: 'games.loop.stats',
    load: () => import('../games/loop/index.js'),
  },
  {
    id: 'balance',
    saveKey: 'games.balance.saved', // its unfinished game, for resuming after a reload
    title: 'Balance Priorities',
    blurb: 'Level the scale with every block',
    statsKey: 'games.balance.stats',
    load: () => import('../games/balance/index.js'),
  },
  {
    id: 'mines',
    saveKey: 'games.mines.saved', // its unfinished game, for resuming after a reload
    title: 'No-Guess Mines',
    blurb: 'Find every mine by logic alone',
    statsKey: 'games.mines.stats',
    load: () => import('../games/mines/index.js'),
  },
  {
    id: 'pipes',
    saveKey: 'games.pipes.saved', // its unfinished game, for resuming after a reload
    title: 'Watering the Garden',
    blurb: 'Turn the pipes, water every plant',
    statsKey: 'games.pipes.stats',
    load: () => import('../games/pipes/index.js'),
  },
  {
    id: 'chain',
    saveKey: 'games.chain.saved', // its unfinished game, for resuming after a reload
    title: 'Word Chain',
    blurb: 'Change one letter at a time',
    statsKey: 'games.chain.stats',
    load: () => import('../games/chain/index.js'),
  },
  {
    id: 'fleet',
    saveKey: 'games.fleet.saved', // its unfinished game, for resuming after a reload
    title: 'Sink the Fleet',
    blurb: 'Find and sink the hidden ships',
    statsKey: 'games.fleet.stats',
    load: () => import('../games/fleet/index.js'),
  },
];

export const getGame = id => games.find(g => g.id === id);
