// Comet Canyon Kart Club — track, racers and items.
// A sunset desert-canyon grand prix drawn entirely in code: dark asphalt ribbon on
// warm sand, red-rock mesas, saguaro cacti, lantern poles and a checkered finish.
// Original idea, art and names; no commercial game is copied.

export const W = 1280, H = 720;
export const LAPS = 3;
export const TRACK_HALF = 118;          // half the asphalt width, world px
export const WORLD = { w: 2600, h: 1900 };

// Closed-loop centreline control points (Catmull-Rom sampled in world.js).
// Start/finish sits on the long south straight so the grid, grandstand and
// checkered line share one readable frame.
export const CONTROL = [
  [700, 1560], [1150, 1600], [1600, 1560], [1980, 1400], [2180, 1120],
  [2050, 820], [1720, 700], [1500, 430], [1150, 300], [760, 340],
  [470, 560], [380, 900], [430, 1240], [540, 1460],
];

export const RACERS = [
  { name: 'YOU',     color: '#12c2b8', dark: '#0a7d78', helmet: '#ffd23f', skill: 1.00 },
  { name: 'PICO',    color: '#ff5964', dark: '#b02a35', helmet: '#ffffff', skill: 0.985 },
  { name: 'JUNIPER', color: '#7ac74f', dark: '#4c8430', helmet: '#ffe9a8', skill: 0.975 },
  { name: 'ORO',     color: '#ffb703', dark: '#b97e02', helmet: '#3a2a12', skill: 0.965 },
  { name: 'VELVET',  color: '#9b5de5', dark: '#653a9e', helmet: '#ffd6ff', skill: 0.955 },
  { name: 'BISCUIT', color: '#f4a261', dark: '#b96a32', helmet: '#fff3e2', skill: 0.945 },
  { name: 'NOVA',    color: '#4361ee', dark: '#2a3f9e', helmet: '#caf0f8', skill: 0.935 },
  { name: 'PEPPER',  color: '#ef476f', dark: '#a92c4d', helmet: '#ffe5ec', skill: 0.925 },
];

// 6 pick-up items. Weights shift with race position: leaders get defence,
// the back of the pack gets speed — the classic kart catch-up, tuned mild.
export const ITEMS = {
  chili:   { label: 'TURBO CHILI',   short: 'CHILI',   color: '#e63946', blurb: '2.2 s of flame boost' },
  shield:  { label: 'BUBBLE SHIELD', short: 'SHIELD',  color: '#4cc9f0', blurb: 'blocks one hit, 8 s' },
  weed:    { label: 'TUMBLEWEED',    short: 'WEED',    color: '#c9a227', blurb: 'drop a spinning trap' },
  devil:   { label: 'DUST DEVIL',    short: 'DEVIL',   color: '#e0aa6e', blurb: 'spins the kart ahead' },
  spur:    { label: 'GOLDEN SPUR',   short: 'SPUR',    color: '#ffd60a', blurb: 'boost + invincible, 3 s' },
  magnet:  { label: 'COMET MAGNET',  short: 'MAGNET',  color: '#b5179e', blurb: 'yanks you toward 1st' },
};
export const ITEM_KEYS = Object.keys(ITEMS);

// Item-crate rows: fractions of lap length, lateral offsets across the asphalt.
export const CRATE_ROWS = [0.10, 0.30, 0.50, 0.68, 0.86];
export const CRATE_LANES = [-62, 0, 62];
// 12 boost pads on corner exits / straights.
export const PAD_AT = [0.045, 0.13, 0.21, 0.29, 0.37, 0.45, 0.53, 0.61, 0.69, 0.77, 0.85, 0.93];
export const PAD_LANE = [0, -45, 45, 0, -45, 45, 0, -45, 45, 0, -45, 45];

export const TITLE = 'Comet Canyon Kart Club';
export const SUBTITLE = '8 karts · 3 laps · 6 items · 12 boost pads · drift for boost';
