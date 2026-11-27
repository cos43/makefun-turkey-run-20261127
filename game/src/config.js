// Turkey Run — a Thanksgiving escape. All tuning lives here so the rest of
// the game reads like the design, not a pile of magic numbers.
export const VIEW = { w: 960, h: 600 };
export const GROUND_Y = 512; // y of the ground line, in canvas pixels
export const TURKEY_X = 185; // the turkey stays here; the world scrolls past
export const PX_PER_METER = 50;
export const ESCAPE_DISTANCE_M = 1500; // reach the forest gate and you are free

export const PHYSICS = {
  gravity: 2200, // px / s^2 — floaty enough that a timed jump clears a fence
  jumpVelocity: -950, // first jump
  doubleJumpVelocity: -800, // second jump, mid-air
  maxFall: 1200,
  slideTime: 0.42, // seconds crouched
  dashTime: 0.32, // seconds of dash
  dashCooldown: 2.4, // seconds between dashes
  dashSpeedMult: 1.85,
  hitInvulnerable: 1.25, // seconds of mercy after a hit
};

export const RUN = {
  baseSpeed: 265, // px / s at the start line
  speedPer100m: 6, // px / s added per 100 m run
  maxSpeed: 500,
  farmerGapStart: 110, // px behind the turkey when the run starts
  farmerCloseIn: 46, // px the farmer gains on every hit
  farmerRecover: 9, // px / s the gap grows back while running clean
  farmerAlarmGap: 62, // px: closer than this and the alarm sounds
  startLives: 3,
};

// The run crosses three places on the way to the forest. Each stage has its
// own palette, its own hazards and its own spawn rhythm.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    fromM: 0,
    skyTop: '#f7b733',
    skyMid: '#fbd786',
    skyBot: '#e8955a',
    ground: '#8a5a2b',
    groundTop: '#a9713a',
    hill: '#c98a3d',
    accent: '#7a4a1f',
    spawnEvery: [1.15, 1.75], // seconds between hazards, [min, max]
    hazards: ['fence', 'knife', 'pumpkin', 'branch', 'corn'],
  },
  {
    id: 'barn',
    name: 'THE BARN',
    fromM: 400,
    skyTop: '#5d3a1a',
    skyMid: '#8a5a2e',
    skyBot: '#b07a3e',
    ground: '#4a2c14',
    groundTop: '#6b4423',
    hill: '#7a4d24',
    accent: '#2e1a08',
    spawnEvery: [1.0, 1.6],
    hazards: ['fence', 'knife', 'knife', 'pumpkin', 'branch', 'corn'],
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    fromM: 900,
    skyTop: '#7a2e1d',
    skyMid: '#a34a28',
    skyBot: '#c97a3e',
    ground: '#3d1f10',
    groundTop: '#5d3018',
    hill: '#6e3a1c',
    accent: '#2a1208',
    spawnEvery: [0.9, 1.45],
    hazards: ['oven', 'knife', 'oven', 'knife', 'corn'],
  },
  {
    id: 'forest',
    name: 'THE FOREST GATE',
    fromM: 1400,
    skyTop: '#2e5d33',
    skyMid: '#5d8a4a',
    skyBot: '#a3b86a',
    ground: '#3d5a26',
    groundTop: '#527a35',
    hill: '#476b2e',
    accent: '#1f3d1f',
    spawnEvery: [1.1, 1.6],
    hazards: ['fence', 'knife', 'corn'],
  },
];

export const SCORE = {
  perMeter: 10,
  corn: 10,
  feather: 50,
  pie: 25,
};

// Sizes are in canvas pixels, tuned so a jump clears a fence but an oven
// needs a well-timed jump (or a dash straight through it).
export const HAZARDS = {
  knife: { w: 52, h: 30, y: GROUND_Y - 30, kind: 'knife' },
  fence: { w: 34, h: 58, y: GROUND_Y - 58, kind: 'fence' },
  oven: { w: 96, h: 118, y: GROUND_Y - 118, kind: 'oven' },
  pumpkin: { w: 44, h: 42, y: GROUND_Y - 42, kind: 'pumpkin', roll: true },
  // A low branch strung between two posts: jump into it and you bounce off,
  // slide under it and you sail through (a sliding turkey is 34 px tall).
  branch: { w: 70, h: 38, y: GROUND_Y - 78, kind: 'branch' },
};

export const PICKUPS = {
  corn: { r: 13, kind: 'corn' },
  feather: { r: 15, kind: 'feather' },
  pie: { r: 16, kind: 'pie' },
};
