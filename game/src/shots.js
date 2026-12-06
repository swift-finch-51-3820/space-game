// DRIFTWARD — the screenshot scenes. A ?shot=<name> query stages one fixed,
// deterministic moment of the game itself (same seed, same chart) for the
// maker's screenshots in shots.json: the cover's flight, a survey coming
// home, the how-to screen, and the victory card. Nothing here is drawn
// that the game cannot draw; it only places the ship and settles the log.

import { ECONOMY, WORLD_W, WORLD_H } from './config.js';
import { KINDS } from './world.js';
import { computeCamera } from './render.js';

function bodiesOf(state, kind) {
  return state.world.bodies.filter((b) => b.kind === kind);
}

function primes(state) {
  return state.world.bodies.filter((b) => b.prime);
}

function placeShipNear(state, body, dx, dy, angle) {
  state.ship.x = body.x + dx;
  state.ship.y = body.y + dy;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = angle;
}

function revealNear(state, cx, cy, radius) {
  for (const b of state.world.bodies) {
    if (Math.hypot(b.x - cx, b.y - cy) < radius) b.revealed = true;
  }
}

// The cover: mid-flight, thrust lit, a scan pulse rolling out, a course
// laid to a Prime World, the log already telling the voyage's story.
function stagePlay(state, panel) {
  const prime = primes(state)[0];
  const ice = bodiesOf(state, 'ice')[0];
  ice.surveyed = true;
  prime.surveyed = true;
  state.primesDone = 1;
  state.discoveries = 3;
  state.data = 132;
  state.fuel = 64;
  state.days = 18.4;
  // approach the charted prime from the direction of open space, so the
  // ship stays inside the Veil wherever the seed happened to plant it
  const dx = prime.x < WORLD_W / 2 ? 330 : -330;
  const dy = prime.y < WORLD_H / 2 ? 150 : -150;
  placeShipNear(state, prime, dx, dy, Math.atan2(-dy, -dx));
  state.ship.x = Math.max(60, Math.min(WORLD_W - 60, state.ship.x));
  state.ship.y = Math.max(60, Math.min(WORLD_H - 60, state.ship.y));
  revealNear(state, state.ship.x, state.ship.y, 620);
  const target = primes(state).find((b) => !b.surveyed) || prime;
  state.target = target;
  state.scan = { r: 150, maxR: ECONOMY.scanRadiusUpgraded, seen: new Set() };
  state.ship.thrusting = true;
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      x: state.ship.x - i * 7 - 12,
      y: state.ship.y + i * 2.9 + 5,
      vx: -30,
      vy: 12,
      life: 0.5,
      maxLife: 0.55,
      color: i % 3 ? '#ff9f43' : '#ffd166',
      size: 2 + (i % 4) * 0.7,
    });
  }
  panel.log(6, 'Charter received: survey the five Prime Worlds before the Veil closes on day 60.', 'find');
  panel.log(9, 'Scan: ' + ice.name + ' \u2014 Ice Giant.', '');
  panel.log(11, 'Surveyed ' + ice.name + ' (Ice Giant): Cracked the rim ice and siphoned volatiles: tanks filled. [+11 DATA \u00b7 +21 FUEL]', 'good');
  panel.log(15, '\u2605 PRIME WORLD CHARTED \u2014 ' + prime.name + ' (1/5). Canopy seas to the horizon; the air reads breathable.', 'find');
  panel.log(18, 'Course laid for ' + target.name + '. Gravity off ' + prime.name + ' is bending the drift \u2014 free speed, if flown right.', '');
  state.screen = 'play';
  state.started = true;
}

// A survey coming home: the Lark settled on an ice giant's orbit ring, the
// banner up, the tanks refilled, the next Prime World already targeted.
// The ice giant chosen is the one with the most company on the chart.
function stageDiscovery(state, panel) {
  const ices = bodiesOf(state, 'ice');
  const others = ices.filter((b) => b !== ices[0]);
  const pool = others.length ? others : ices;
  let ice = pool[0];
  let bestCount = -1;
  for (const candidate of pool) {
    const count = state.world.bodies.filter((b) => Math.hypot(b.x - candidate.x, b.y - candidate.y) < 780).length;
    if (count > bestCount) {
      bestCount = count;
      ice = candidate;
    }
  }
  const prime = primes(state)[0];
  prime.surveyed = true;
  ice.surveyed = true;
  state.primesDone = 1;
  state.discoveries = 5;
  state.data = 148;
  state.fuel = 86;
  state.days = 26.2;
  const orbitR = ice.radius + 54;
  placeShipNear(state, ice, orbitR * 0.58, -orbitR * 0.55, -0.6);
  state.ship.vx = 0;
  state.ship.vy = 0;
  revealNear(state, ice.x, ice.y, 760);
  state.target = primes(state).find((b) => !b.surveyed) || null;
  state.banner = {
    title: 'SURVEYED \u2014 ' + ice.name.toUpperCase(),
    text: 'Blue-white giant, storms like slow cathedrals. Fuel siphoned.  [+12 DATA \u00b7 +22 FUEL]',
    color: '#6dffa8',
    until: 9999,
  };
  panel.log(12, 'Scan: ' + ice.name + ' \u2014 Ice Giant.', '');
  panel.log(17, 'Surveyed a barren rock: Dust, craters, honest silence. [+14 DATA]', 'good');
  panel.log(21, '\u2605 PRIME WORLD CHARTED \u2014 ' + prime.name + ' (1/5).', 'find');
  panel.log(24, 'Asteroid strike in the Shatterbelt. Hull at 88.', 'bad');
  panel.log(26, 'Surveyed ' + ice.name + ' (Ice Giant): Blue-white giant, storms like slow cathedrals. Fuel siphoned. [+12 DATA \u00b7 +22 FUEL]', 'good');
  state.screen = 'play';
  state.started = true;
}

function stageHowTo(state, panel) {
  stagePlay(state, panel);
  state.banner = null;
  state.scan = null;
  state.screen = 'howto';
}

// The victory card: every Prime World charted, the log's work done.
function stageEnd(state, panel) {
  for (const p of primes(state)) {
    p.surveyed = true;
    p.revealed = true;
  }
  const crystal = bodiesOf(state, 'crystal')[0];
  if (crystal) crystal.surveyed = true;
  state.primesDone = ECONOMY.primeWorlds;
  state.discoveries = 14;
  state.data = 486;
  state.fuel = 23;
  state.hull = 78;
  state.days = 47;
  const last = primes(state)[ECONOMY.primeWorlds - 1];
  placeShipNear(state, last, -120, 90, 0.4);
  revealNear(state, last.x, last.y, 800);
  state.endText = 'All five Prime Worlds are on the chart, with 13 star-days to spare. The Lark comes home heavy with data and light on fuel.';
  panel.log(47, '\u2605 PRIME WORLD CHARTED \u2014 ' + last.name + ' (5/5). The expanse is charted.', 'find');
  state.screen = 'win';
  state.started = true;
}

export function applyShot(state, panel, name) {
  if (name === 'play') stagePlay(state, panel);
  else if (name === 'discovery') stageDiscovery(state, panel);
  else if (name === 'howto') stageHowTo(state, panel);
  else if (name === 'end') stageEnd(state, panel);
  else stagePlay(state, panel);
  computeCamera(state);
  panel.setResources(state);
  panel.setTarget(state);
  panel.setUpgrades(state);
}
