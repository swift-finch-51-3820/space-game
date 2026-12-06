// DRIFTWARD — tuning, layout and palette for the whole game.
// Every number the other files argue about lives here.

// The page is a fixed 1280x720 stage: a header strip, the star map on the
// left, the ship's panel on the right, and a controls strip under both.
export const STAGE_W = 1280;
export const STAGE_H = 720;
export const MAP_W = 892; // canvas pixels
export const MAP_H = 616;

// The charted expanse is bigger than the screen; the camera follows the ship.
export const WORLD_W = 2400;
export const WORLD_H = 1500;

export const SHIP = {
  radius: 11,
  turnRate: 3.4, // radians per second
  thrustAccel: 165, // px per second squared
  retroAccel: 120,
  startFuel: 100,
  startHull: 100,
};

export const ECONOMY = {
  thrustBurn: 5.2, // fuel per second at full thrust
  retroBurn: 4.2,
  scanCost: 3,
  scanRadius: 340,
  scanRadiusUpgraded: 540,
  surveyDays: 2, // star-days a survey takes
  dayLimit: 60, // star-days before the Veil closes
  daysPerSecond: 0.32, // star-days of flight time per real second
  primeWorlds: 5, // survey all of these to win
};

export const PHYSICS = {
  gravityRadius: 320, // planets pull inside this range
  gravityStrength: 5200, // accel = strength * (radius/26) / distance, capped
  orbitPad: 54, // orbit ring sits this far above a planet's surface
  orbitMaxSpeed: 58, // be slower than this, inside the ring, to survey
  asteroidDamage: 7,
  planetHitDamage: 10,
};

export const COLORS = {
  space: '#070b1a',
  spaceDeep: '#04060f',
  starDim: '#8fa3c7',
  starBright: '#e8efff',
  veil: '#3b2a63',
  veilSoft: 'rgba(88, 62, 160, 0.16)',
  ship: '#ffd166',
  shipBody: '#f4f6fb',
  flame: '#ff9f43',
  scan: '#5ee6ff',
  course: '#ffd166',
  prime: '#ffcf5c',
  good: '#6dffa8',
  warn: '#ffb35c',
  bad: '#ff6b6b',
  ink: '#dfe7f5',
};
