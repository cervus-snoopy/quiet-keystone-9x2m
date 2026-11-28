// KEYSTONE — the numbers and block kinds. Every block carries a WEIGHT: heavy ore
// barely bridges a gap, light beams span far. `span` is how many horizontal steps of
// unsupported overhang the block can carry before it sags and falls.
export const TILE = 16;
export const STEP = 1 / 60;
export const REACH = 6.2;
export const MAX_HP = 5;
export const WORLD_W = 168;
export const WORLD_H = 96;

// A landing faster than this costs a heart, and no single landing ever costs more
// than one: the vault is a long way down and a fall there should sting, not end a run.
export const FALL_DAMAGE_THRESHOLD = 26;
export const FALL_DAMAGE_CAP = 1;

// How long a block shakes, cracks and creaks before its support lets go.
export const TELL_SECONDS = 2.1;

export const AIR = 0;
export const MOSS = 1;
export const LOAM = 2;
export const GNEISS = 3;
export const UMBER = 4;
export const FERRITE = 5;
export const CRYSTAL = 6;
export const VAULTSTONE = 7;
export const BEAM = 8;
export const KEYSTONE = 9;

// The shrine's door is three blocks tall, cut through both pillars, so a climber can
// walk under the notch and still see the arch standing over them.
export const SHRINE_DOOR = 3;

// id, name, family, span, weight, hardness, drop, solid, glow
export const BLOCKS = [
  null,
  { name: 'Mossbed', span: 4, weight: 1, hardness: 0.32, drop: LOAM, color: '#3f6b3a', light: '#6f9b4b', dark: '#2b4a2b', fleck: '#8fbd58' },
  { name: 'Loam', span: 3, weight: 2, hardness: 0.42, drop: LOAM, color: '#6a4a32', light: '#8b6444', dark: '#48301f', fleck: '#a97e55' },
  { name: 'Gneiss', span: 5, weight: 3, hardness: 0.9, drop: GNEISS, color: '#666a74', light: '#8d929e', dark: '#44474f', fleck: '#b3b9c6' },
  { name: 'Umber Rock', span: 5, weight: 4, hardness: 1.25, drop: UMBER, color: '#474456', light: '#66617a', dark: '#2d2b3a', fleck: '#8b7fa6' },
  { name: 'Ferrite Vein', span: 4, weight: 5, hardness: 1.7, drop: FERRITE, color: '#5c5a66', light: '#8a7f79', dark: '#3a3742', fleck: '#e08a45' },
  { name: 'Keystone Crystal', span: 3, weight: 2, hardness: 1.1, drop: 0, color: '#2b3a63', light: '#6ef0ff', dark: '#1a2340', fleck: '#ff7ad9', glow: '#6ef0ff' },
  { name: 'Vaultstone', span: 99, weight: 9, hardness: 4.5, drop: 0, color: '#26243a', light: '#3d3a58', dark: '#161422', fleck: '#6a5f96' },
  { name: 'Scaffold Beam', span: 7, weight: 1, hardness: 0.28, drop: BEAM, color: '#a1743f', light: '#c99a5c', dark: '#6d4a25', fleck: '#e0b878' },
  { name: 'Keystone', span: 8, weight: 2, hardness: 1.5, drop: 0, color: '#4a3568', light: '#ffd479', dark: '#2a1c40', fleck: '#fff0b8', glow: '#ffcf6e' },
];

export const INVENTORY_ORDER = [BEAM, GNEISS, LOAM, UMBER, FERRITE];

export const PALETTE = {
  skyTop: '#101426',
  skyMid: '#252a4a',
  skyLow: '#59486b',
  sun: '#ffb765',
  hillFar: '#20233c',
  hillNear: '#171a2e',
  ink: '#f3ece0',
  amber: '#ffcf6e',
  cyan: '#6ef0ff',
  rose: '#ff7ad9',
  danger: '#ff5f6d',
  panel: 'rgba(14,16,28,0.78)',
};

export function blockName(id) {
  return BLOCKS[id]?.name ?? 'Air';
}

export function isSolid(id) {
  return id !== AIR;
}
