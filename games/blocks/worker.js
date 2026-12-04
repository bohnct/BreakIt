import { generateLevel, bestTable } from './engine.js';

// Two jobs: make a level, or (given one) list every arrangement's fewest moves left.
self.onmessage = e => {
  self.postMessage(e.data.table ? bestTable(e.data.level) : generateLevel(e.data));
};
