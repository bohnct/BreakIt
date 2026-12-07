// The puzzle colours ("Vivid"): the app's original palette made brighter, with its near-duplicate
// oranges and teals swapped for pink, purple, sky blue and brown. See docs/colours.md for how it was
// chosen, the scores, and the other schemes considered.
// Ordered so the first few, which small levels use, are the most different from each other.
export const VIVID = [
  '#f94144', // red
  '#ffd43b', // yellow
  '#14a38b', // teal
  '#8a4fd0', // purple
  '#6fd6f2', // sky
  '#ff8c1a', // orange
  '#3a86ff', // blue
  '#7cc94a', // green
  '#f15bb5', // pink
  '#9c5418', // brown
];

// Six colours for games where telling pieces apart is the whole puzzle (Cleaning Up, Folding
// Laundry): the first six, which stay apart for colour-blind players too.
export const SORT_COLOURS = VIVID.slice(0, 6);
