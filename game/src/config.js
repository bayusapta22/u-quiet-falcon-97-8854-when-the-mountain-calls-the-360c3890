// Every tuning number, name and colour in one place. The pass is one grid, 78 wide by 36
// high, cut into nine regions of 26 by 12 in a 3 by 3 layout. The renderer draws it on a
// 1280 by 720 canvas with a side panel, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, cols: 78, rows: 36, cell: 16 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER_MAX_HP = 20;

/** Regions of the pass, west to east, north to south. */
export const REGIONS = [
  { name: 'Pine Gate', note: 'the trailhead pines' },
  { name: 'Switchback', note: 'the zig-zag climb' },
  { name: 'Shrine of Winds', note: 'the wind-torn shrine' },
  { name: 'Frozen Falls', note: 'the ice-blue falls' },
  { name: 'Dark Hollow', note: 'the lightless hollow' },
  { name: 'High Pass', note: 'the cold high pass' },
  { name: 'Scree Field', note: 'the sliding stones' },
  { name: 'Old Shrine', note: 'the mossy old shrine' },
  { name: 'Summit', note: 'the bare summit' },
];

export const REGION_COLS = 26;
export const REGION_ROWS = 12;

/** The three quests, one per seed. */
export const QUESTS = [
  { key: 'relic', verb: 'Recover the relic', goal: 'R', goalName: 'the relic' },
  { key: 'curse', verb: 'Break the curse', goal: 'S', goalName: 'the curse-stone' },
  { key: 'beast', verb: 'Drive out the beast', goal: 'B', goalName: 'the beast' },
];

/** Gear: what it is, what danger it opens, and the letter it shows as on the map. */
export const GEAR = [
  { key: 'rope', letter: 'r', name: 'climbing rope', opens: 'the crevasse' },
  { key: 'lantern', letter: 'l', name: 'lantern', opens: 'the dark hollow' },
  { key: 'cloak', letter: 'c', name: 'warm cloak', opens: 'the cold high pass' },
  { key: 'boots', letter: 'b', name: 'iron boots', opens: 'the scree' },
];

/** Creatures that block the trail: name, letter, and how hard they are to fight. */
export const CREATURES = [
  { key: 'wolf', letter: 'w', name: 'a grey wolf', fight: 0.6 },
  { key: 'herd', letter: 'g', name: 'a goat-herd', fight: 0.75 },
  { key: 'storm', letter: 's', name: 'a mountain storm', fight: 0.5 },
];

export const PALETTE = {
  backdrop: '#0d0f14',
  map: '#12151d',
  wall: '#5a6274',
  trail: '#8b93a3',
  grass: '#5f7a4e',
  pine: '#3f7a44',
  stream: '#4f8fbf',
  peak: '#aab4c8',
  crevasse: '#2b3a55',
  scree: '#9a8a6a',
  dark: '#1a1d27',
  player: '#ffd94d',
  goal: '#ff7ad9',
  gear: '#7ae0ff',
  creature: '#ff6b5e',
  panel: '#1b1f2a',
  panelEdge: '#333a4d',
  text: '#eef1f5',
  muted: '#9aa3b5',
  gold: '#f2c94c',
  danger: '#ff6b5e',
  good: '#7ae0a0',
};

export const FONT = '"IBM Plex Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best outcome is kept between visits (this browser only). */
export const BEST_KEY = 'mountain-calls.best';
