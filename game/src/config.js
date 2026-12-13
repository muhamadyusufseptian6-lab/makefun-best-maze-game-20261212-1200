// config.js — the seven flooded vaults Wren must chart, and why each is harder.
export const GAME_TITLE = "TIDEWARDEN'S CHART";
export const GAME_PITCH = '7 flooded vaults · 3 brass keys · 2 silt hounds · 1 drowned stair';
export const HERO = 'Wren, tidewarden of Port Sable';
export const RIVAL = 'Old Tam, who charted six vaults and drowned on the seventh';

// cols/rows: maze size. tide: seconds before the water returns. oil: lantern fuel.
// hounds: silt hounds that hunt by smell. dark: lantern radius in cells.
// sluice: a pair of drain-grates that swap Wren across the vault.
export const VAULTS = [
  { name: 'The Salt Steps',   cols: 13, rows: 9,  tide: 150, oil: 100, hounds: 0, dark: 3.4, sluice: false, chests: 2,
    why: 'Learn the chart: corridors you walk ink themselves in.' },
  { name: 'Brass Sluice',     cols: 15, rows: 11, tide: 165, oil: 95,  hounds: 0, dark: 3.2, sluice: false, chests: 2,
    why: 'First tide-gate. No brass key, no way through.' },
  { name: 'Hound Gallery',    cols: 17, rows: 11, tide: 175, oil: 90,  hounds: 1, dark: 3.0, sluice: false, chests: 3,
    why: 'A silt hound hunts your smell. Dead ends cost oil.' },
  { name: 'Sunken Archive',   cols: 19, rows: 13, tide: 195, oil: 88,  hounds: 1, dark: 2.9, sluice: true,  chests: 3,
    why: 'Sluice-grates swap you across the vault — both ways.' },
  { name: 'The Tide Engine',  cols: 21, rows: 13, tide: 205, oil: 84,  hounds: 2, dark: 2.7, sluice: true,  chests: 4,
    why: 'Two hounds, a shorter candle, and the water is quicker.' },
  { name: 'Bell Vault',       cols: 23, rows: 15, tide: 225, oil: 80,  hounds: 2, dark: 2.6, sluice: true,  chests: 4,
    why: 'Old Tam drowned here. His chalk marks still warn you.' },
  { name: 'The Drowned Stair', cols: 25, rows: 15, tide: 240, oil: 78, hounds: 2, dark: 2.5, sluice: true,  chests: 5,
    why: 'The last chart. Reach the stair before the tide does.' },
];

export const SCORE = {
  step: 0, newCell: 4, chest: 150, key: 120, gate: 200, compass: 90,
  flask: 40, sluice: 60, vault: 600, tideSecondLeft: 6, parBonus: 250,
};
export const SILT_PENALTY_SECONDS = 4;   // a dead end is soft silt: wading out eats tide time
export const HOUND_PENALTY_OIL = 22;     // a hound that catches you shakes the lantern
export const OIL_PER_STEP = 0.32;
export const FLASK_OIL = 34;

export const PALETTE = {
  ink: '#0b2229', deep: '#0e2c34', teal: '#175263', tealLight: '#2a7d8c',
  parchment: '#e8d9b0', parchmentDim: '#cdbb8a', brass: '#c9a24b', brassBright: '#f0c75e',
  coral: '#e4572e', seafoam: '#7fd1c0', bone: '#f4ecd8', danger: '#d64545',
};
