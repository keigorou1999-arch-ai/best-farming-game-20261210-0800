// Every fixed number of Ebb Acre in one place: the canvas layout, the map, the calendar,
// the clock and the palette. Rules files import from here; nothing here imports anything.

/** The logical canvas; it is scaled to fit the window, letterboxed. */
export const VIEW = { width: 1280, height: 800 };
export const TILE = 40;
export const COLS = 24;
export const ROWS = 17;
/** Where the map sits on the canvas: under the top bar, left of the side panel. */
export const MAP = { x: 0, y: 56, width: COLS * TILE, height: ROWS * TILE };
export const TOP_BAR = { height: 56 };
export const PANEL = { x: 960, y: 56, width: 320, height: 744 };
export const HOTBAR = { x: 0, y: 736, width: 960, height: 64 };

/** Map rows, top to bottom: the yard, the farm path, the fields, the first dyke, the saltings, the sea. */
export const ROW_PATH = 3;
export const ROW_FIELD_TOP = 4;
export const DYKE_START = 10;
/** Each reclaim moves the dyke down to the next of these rows. */
export const DYKE_STEPS = [10, 12, 13];
export const ROW_SEA = 15;

/** Where the fixed buildings stand (tile rectangles: col, row, width, height). */
export const PLACES = {
  house: { col: 1, row: 0, w: 4, h: 3 },
  well: { col: 6, row: 2, w: 1, h: 1 },
  crate: { col: 8, row: 2, w: 1, h: 1 },
  barn: { col: 16, row: 0, w: 4, h: 3 },
  pond: { col: 21, row: 1, w: 3, h: 2 },
  scarecrow: { col: 15, row: 8, w: 1, h: 1 },
  jetty: { col: 20, row: 13, w: 1, h: 2 },
};
/** The jetty runs out from the saltings into the channel; the boat rides the tide beside it. */
export const JETTY = { col: 20, row: 13, length: 4 };
/** The fenced duck run beside the pond: ducks wander here and lay here. */
export const DUCK_RUN = { col: 20, row: 3, w: 4, h: 3 };

/** The calendar: four seasons of seven days; the lease falls due at the end of day 28. */
export const SEASONS = ['Thaw', 'Bloom', 'Harvest', 'Frost'];
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = SEASONS.length * DAYS_PER_SEASON;
export const LEASE_DUE = 1800;
/** The moon's cycle drives the tides: a spring tide every 14 days, a neap tide halfway between. */
export const LUNAR_DAYS = 14;

/** The clock: the day runs from 06:00 to midnight, ten game minutes to a real second (108 s a day). */
export const DAY_START = 6 * 60;
export const DAY_END = 24 * 60;
export const MINUTES_PER_SECOND = 10;

/** The farmer. */
export const PLAYER = { speed: 165, reach: 1.7, swing: 0.3, energy: 100 };
export const START = { coins: 120, seeds: { barley: 6, beet: 2 }, can: 20 };

/** A warm ledger-and-loam palette, chosen once and used everywhere. */
export const PALETTE = {
  ink: '#2b2118',
  inkSoft: '#5a4632',
  paper: '#f2e6c9',
  paperDark: '#e3d2a8',
  paperEdge: '#b89b66',
  grass: '#8f9a4c',
  grassDark: '#76823c',
  grassLight: '#a9b25e',
  path: '#c9a66b',
  pathDark: '#b08c52',
  soil: '#7a4a2a',
  soilDark: '#5e3620',
  soilWet: '#4b2a19',
  furrow: '#643b22',
  marsh: '#7d8a58',
  marshDark: '#646f43',
  mud: '#8b7a5c',
  sea: '#3f6e73',
  seaDeep: '#2f5960',
  foam: '#e9e2cf',
  dyke: '#a38a5c',
  stone: '#8c7f6c',
  roof: '#b5583a',
  roofDark: '#8e3f28',
  wall: '#e7d4a8',
  timber: '#6d4a2c',
  straw: '#e8cf86',
  ochre: '#d9a441',
  rust: '#a8482e',
  leaf: '#5f8a3a',
  leafDark: '#44682a',
  leafLight: '#8db352',
  sky: '#c7d6cf',
  salt: '#d8d2c0',
};

export const FONT = {
  title: '700 54px Georgia, "Times New Roman", serif',
  heading: '700 22px Georgia, "Times New Roman", serif',
  big: '700 26px Georgia, "Times New Roman", serif',
  body: '600 17px "Trebuchet MS", "Gill Sans", sans-serif',
  small: '600 14px "Trebuchet MS", "Gill Sans", sans-serif',
};
