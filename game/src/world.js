// DRIFTWARD — charts the Veiled Expanse: planet kinds, names, the seeded
// placement of worlds, derelicts, echo relics and the asteroid belt, and
// the discovery text a survey of each kind brings back.

import { WORLD_W, WORLD_H, ECONOMY } from './config.js';
import { makeRng, randRange, randInt, pick } from './random.js';

// Each kind: how it looks (two-tone palette), what a survey yields, and the
// lines the ship's log writes home about it. Prime worlds are ordinary
// kinds wearing a gold ring — the five the charter must survey to win.
export const KINDS = {
  verdant: {
    label: 'Verdant World',
    colors: ['#7ee787', '#1f7a4d'],
    data: [30, 46],
    fuel: 0,
    hull: 0,
    lines: [
      'Canopy seas to the horizon; the air reads breathable.',
      'Ruined orchard-cities under the green. Someone farmed here once.',
      'Spore-light forests. Samples sealed, crew humming old songs.',
    ],
  },
  ocean: {
    label: 'Ocean World',
    colors: ['#6ec3ff', '#1450a0'],
    data: [22, 34],
    fuel: 6,
    hull: 0,
    lines: [
      'One world-wide sea. Skimmed hydrogen off the swell: +fuel.',
      'Something vast moved under the survey lights and did not surface.',
      'Warm currents, plankton glow. Tanks topped up from the foam.',
    ],
  },
  barren: {
    label: 'Barren Rock',
    colors: ['#c9b8a3', '#6e5a44'],
    data: [10, 18],
    fuel: 0,
    hull: 0,
    lines: [
      'Dust, craters, honest silence. Charted and left to its quiet.',
      'A dead world, but the core samples sing with rare metals.',
      'Nothing lives here. The map is richer for knowing it.',
    ],
  },
  ice: {
    label: 'Ice Giant',
    colors: ['#bfe9ff', '#3d7ea6'],
    data: [8, 14],
    fuel: 20,
    hull: 0,
    lines: [
      'Cracked the rim ice and siphoned volatiles: tanks filled.',
      'Blue-white giant, storms like slow cathedrals. Fuel siphoned.',
      'The rings are frozen rivers. We drank deep and moved on.',
    ],
  },
  ember: {
    label: 'Ember World',
    colors: ['#ffb35c', '#a02c22'],
    data: [34, 48],
    fuel: 0,
    hull: -12,
    lines: [
      'Radiation belts like forge-fire. Rich scans — the hull paid for them.',
      'Lava rivers spell patterns no one taught them. Data rich, hull scorched.',
      'We charted the ember fields from a respectful, stinging distance.',
    ],
  },
  crystal: {
    label: 'Crystal World',
    colors: ['#e3b8ff', '#6d3bbf'],
    data: [42, 60],
    fuel: 0,
    hull: 0,
    lines: [
      'Geodes the size of cities, humming at 40 hertz. Extraordinary data.',
      'The crystals store lightning and old starlight both.',
      'A forest of violet glass. The instruments refused to stop singing.',
    ],
  },
};

const NAME_HEAD = ['Kha', 'Vel', 'Ost', 'Mir', 'Tal', 'Zun', 'Ari', 'Sel', 'Vor', 'Nym', 'Cas', 'Ith', 'Ora', 'Bel', 'Thren', 'Qua', 'Esk', 'Rho'];
const NAME_TAIL = ['aris', 'une', 'oth', 'ira', 'essa', 'on', 'ade', 'ilm', 'ora', 'eth', 'is', 'ur'];

// What a derelict gives when salvaged: the three upgrades, in draw order.
export const UPGRADES = [
  { id: 'lens', name: 'Long-Lens Scanner', line: 'Fitted the derelict\u2019s long-lens array: scan radius widened.' },
  { id: 'sails', name: 'Ion Sail Rig', line: 'Rigged ion sails from the wreck: thrust now sips fuel.' },
  { id: 'plate', name: 'Plated Hull', line: 'Bolted on wreck plating: hull strengthened and patched.' },
];

function planetName(rng, used) {
  for (let tries = 0; tries < 40; tries++) {
    const name = pick(rng, NAME_HEAD) + pick(rng, NAME_TAIL);
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  return 'Unnamed ' + used.size;
}

// Builds the whole expanse from a seed. Bodies keep a respectful distance
// from each other and from the Anchorage where the ship begins.
export function generateWorld(seed) {
  const rng = makeRng(seed);
  const bodies = [];
  const usedNames = new Set();
  const placed = [{ x: 260, y: WORLD_H / 2, r: 90 }]; // the Anchorage berth

  function freeSpot(radius) {
    for (let tries = 0; tries < 300; tries++) {
      const x = randRange(rng, 150, WORLD_W - 150);
      const y = randRange(rng, 150, WORLD_H - 150);
      let ok = true;
      for (const p of placed) {
        const dx = x - p.x;
        const dy = y - p.y;
        if (Math.hypot(dx, dy) < radius + p.r + 120) {
          ok = false;
          break;
        }
      }
      if (ok) return { x, y };
    }
    return { x: randRange(rng, 300, WORLD_W - 300), y: randRange(rng, 300, WORLD_H - 300) };
  }

  function addBody(body) {
    bodies.push(body);
    placed.push({ x: body.x, y: body.y, r: body.radius });
    return body;
  }

  // Fifteen worlds: the five Prime Worlds first (mixed kinds), then the rest.
  const primeKinds = ['verdant', 'crystal', 'ocean', 'ember', 'verdant'];
  for (let i = 0; i < ECONOMY.primeWorlds; i++) {
    const spot = freeSpot(30);
    addBody({
      id: 'prime-' + i,
      kind: primeKinds[i],
      prime: true,
      name: planetName(rng, usedNames),
      x: spot.x,
      y: spot.y,
      radius: randInt(rng, 26, 34),
      revealed: i < 2, // two Prime Worlds are on the charter from the start
      surveyed: false,
      seed: randInt(rng, 1, 99999),
    });
  }
  const fillerKinds = ['ice', 'barren', 'ocean', 'verdant', 'barren', 'ice', 'crystal', 'barren', 'ember', 'ice'];
  for (let i = 0; i < fillerKinds.length; i++) {
    const spot = freeSpot(26);
    addBody({
      id: 'world-' + i,
      kind: fillerKinds[i],
      prime: false,
      name: planetName(rng, usedNames),
      x: spot.x,
      y: spot.y,
      radius: randInt(rng, 20, 30),
      revealed: false,
      surveyed: false,
      seed: randInt(rng, 1, 99999),
    });
  }

  // Three derelicts (upgrades) and two echo relics (reveal a Prime World).
  for (let i = 0; i < 3; i++) {
    const spot = freeSpot(14);
    addBody({
      id: 'derelict-' + i,
      kind: 'derelict',
      prime: false,
      name: 'Derelict ' + ['“Sable Wren”', '“Cartographer”', '“Nineveh”'][i],
      x: spot.x,
      y: spot.y,
      radius: 13,
      revealed: false,
      surveyed: false,
      seed: randInt(rng, 1, 99999),
    });
  }
  for (let i = 0; i < 2; i++) {
    const spot = freeSpot(12);
    addBody({
      id: 'relic-' + i,
      kind: 'relic',
      prime: false,
      name: 'Echo Relic',
      x: spot.x,
      y: spot.y,
      radius: 11,
      revealed: false,
      surveyed: false,
      seed: randInt(rng, 1, 99999),
    });
  }

  // The Shatterbelt: a diagonal band of drifting asteroids.
  const asteroids = [];
  for (let i = 0; i < 34; i++) {
    const t = rng();
    const x = 500 + t * (WORLD_W - 900) + randRange(rng, -70, 70);
    const y = WORLD_H - 260 - t * (WORLD_H - 520) + randRange(rng, -90, 90);
    asteroids.push({
      x,
      y,
      radius: randRange(rng, 7, 16),
      spin: randRange(rng, 0, Math.PI * 2),
      drift: randRange(rng, 2, 7),
      seed: randInt(rng, 1, 99999),
    });
  }

  // Starfield and nebula, drawn by render.js from these seeds alone.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: randRange(rng, 0.6, 1.9), tw: rng() * Math.PI * 2 });
  }
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: randRange(rng, 260, 520), hue: pick(rng, ['#3b2a63', '#173a5e', '#4a2144', '#123f3a']) });
  }

  return {
    seed,
    bodies,
    asteroids,
    stars,
    nebulae,
    anchorage: { x: 260, y: WORLD_H / 2, name: 'Lark\u2019s Anchorage' },
  };
}

// The survey yield of a body, rolled on its own seed so a world always
// gives what it gives: { data, fuel, hull, line }.
export function surveyYield(body) {
  if (body.kind === 'derelict') {
    const idx = Number(body.id.split('-')[1]) || 0;
    const up = UPGRADES[idx % UPGRADES.length];
    return { data: 6, fuel: 0, hull: 0, line: up.line, upgrade: up };
  }
  if (body.kind === 'relic') {
    return { data: 12, fuel: 0, hull: 0, line: 'The relic sang a coordinate into the chart: a Prime World revealed.', reveal: true };
  }
  const kind = KINDS[body.kind];
  const rng = makeRng(body.seed);
  return {
    data: randInt(rng, kind.data[0], kind.data[1]),
    fuel: kind.fuel ? randInt(rng, Math.floor(kind.fuel * 0.8), Math.ceil(kind.fuel * 1.25)) : 0,
    hull: kind.hull,
    line: pick(rng, kind.lines),
  };
}
