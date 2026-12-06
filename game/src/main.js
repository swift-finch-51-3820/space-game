// DRIFTWARD — boot, state, flight physics, scan and survey actions,
// collisions, win and lose, and the frame loop. The rules of the game
// live here; world.js charts the expanse, render.js draws it, panel.js
// keeps the ship's panel, input.js holds the keys.

import { SHIP, ECONOMY, PHYSICS, WORLD_W, WORLD_H, MAP_W, MAP_H } from './config.js';
import { generateWorld, surveyYield, KINDS } from './world.js';
import { drawScene, drawTitle, drawHowTo, drawEnd, computeCamera } from './render.js';
import { createPanel } from './panel.js';
import { createInput, thrustHeld, retroHeld, turnHeld } from './input.js';
import { applyShot } from './shots.js';

const FUEL_MAX = 100;
const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');
const panel = createPanel();

let state = null;
let shotMode = null;

function newGame(seed) {
  const world = generateWorld(seed);
  const s = {
    screen: 'title',
    world,
    ship: {
      x: world.anchorage.x + 58,
      y: world.anchorage.y,
      vx: 0,
      vy: -14,
      angle: -0.5,
      thrusting: false,
      retro: false,
    },
    camX: 0,
    camY: 0,
    fuel: SHIP.startFuel,
    hull: SHIP.startHull,
    hullMax: SHIP.startHull,
    data: 0,
    days: 0,
    primesDone: 0,
    discoveries: 0,
    target: null,
    scan: null,
    surveying: null,
    banner: null,
    prompt: '',
    particles: [],
    upgrades: { lens: false, sails: false, plate: false },
    paused: false,
    time: 0,
    shake: 0,
    driftTimer: 0,
    lastHitLog: -9,
    endText: '',
    started: false,
  };
  computeCamera(s);
  return s;
}

function showBanner(title, text, color, seconds = 4.6) {
  state.banner = { title, text, color, until: state.time + seconds };
}

function startGame() {
  state.screen = 'play';
  state.started = true;
  panel.log(state.days, 'Charter received: survey the five Prime Worlds before the Veil closes on day ' + ECONOMY.dayLimit + '.', 'find');
  panel.log(state.days, 'Two Prime Worlds are already on the chart, gold-ringed. The rest are hiding.', '');
  showBanner('THE CHARTER', 'Survey all 5 \u2605 Prime Worlds. E scans, F surveys from orbit, click lays a course.', '#ffcf5c', 5.2);
}

function nearestBody(maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const b of state.world.bodies) {
    const d = Math.hypot(state.ship.x - b.x, state.ship.y - b.y) - b.radius;
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

function orbitBody() {
  const s = state.ship;
  for (const b of state.world.bodies) {
    const d = Math.hypot(s.x - b.x, s.y - b.y);
    if (d <= b.radius + PHYSICS.orbitPad && Math.hypot(s.vx, s.vy) <= PHYSICS.orbitMaxSpeed) return b;
  }
  return null;
}

function doScan() {
  if (state.scan || state.fuel < ECONOMY.scanCost) {
    if (state.fuel < ECONOMY.scanCost) panel.log(state.days, 'Scan denied: not enough fuel in the tanks.', 'bad');
    return;
  }
  state.fuel -= ECONOMY.scanCost;
  state.scan = { r: 12, maxR: state.upgrades.lens ? ECONOMY.scanRadiusUpgraded : ECONOMY.scanRadius, seen: new Set() };
}

function trySurvey() {
  const b = orbitBody();
  if (!b || b.surveyed || state.surveying) return;
  state.surveying = { body: b, t: 0, need: 1.4 };
}

function completeSurvey(body) {
  const y = surveyYield(body);
  body.surveyed = true;
  state.discoveries += 1;
  state.data += y.data;
  state.days += ECONOMY.surveyDays;
  if (y.fuel) state.fuel = Math.min(FUEL_MAX, state.fuel + y.fuel);
  if (y.hull) state.hull = Math.max(0, state.hull + y.hull);
  const gains = ['+' + y.data + ' DATA'];
  if (y.fuel) gains.push('+' + y.fuel + ' FUEL');
  if (y.hull) gains.push(y.hull + ' HULL');
  if (body.prime) {
    state.primesDone += 1;
    panel.log(state.days, '\u2605 PRIME WORLD CHARTED \u2014 ' + body.name + ' (' + state.primesDone + '/' + ECONOMY.primeWorlds + '). ' + y.line, 'find');
    showBanner('\u2605 PRIME WORLD CHARTED \u2014 ' + body.name.toUpperCase(), y.line + '  [' + gains.join(' \u00b7 ') + ']', '#ffcf5c', 5.4);
  } else if (y.upgrade) {
    state.upgrades[y.upgrade.id] = true;
    if (y.upgrade.id === 'plate') {
      state.hullMax += 40;
      state.hull = Math.min(state.hullMax, state.hull + 40);
    }
    panel.setUpgrades(state);
    panel.log(state.days, 'Salvaged ' + body.name + ': ' + y.upgrade.name + ' fitted. ' + y.line, 'good');
    showBanner('SALVAGE FITTED \u2014 ' + y.upgrade.name.toUpperCase(), y.line + '  [' + gains.join(' \u00b7 ') + ']', '#6dffa8', 5.2);
  } else if (y.reveal) {
    const hidden = state.world.bodies.find((b) => b.prime && !b.revealed);
    if (hidden) hidden.revealed = true;
    panel.log(state.days, body.name + ': ' + y.line + (hidden ? ' It is ' + hidden.name + '.' : ''), 'find');
    showBanner('ECHO RELIC \u2014 A PRIME WORLD REVEALED', y.line + (hidden ? ' Seek ' + hidden.name + ', gold-ringed on the chart.' : ''), '#5ee6ff', 5.4);
  } else {
    const kindLabel = KINDS[body.kind] ? KINDS[body.kind].label : body.kind;
    panel.log(state.days, 'Surveyed ' + body.name + ' (' + kindLabel + '): ' + y.line + ' [' + gains.join(' \u00b7 ') + ']', y.hull ? 'bad' : 'good');
    showBanner('SURVEYED \u2014 ' + body.name.toUpperCase(), y.line + '  [' + gains.join(' \u00b7 ') + ']', '#6dffa8', 4.8);
  }
  if (state.primesDone >= ECONOMY.primeWorlds) {
    state.screen = 'win';
    state.endText = 'All five Prime Worlds are on the chart, with ' + (ECONOMY.dayLimit - Math.floor(state.days)) + ' star-days to spare. The Lark comes home heavy with data and light on fuel.';
  }
}

function lose(reason) {
  state.screen = 'lose';
  state.endText =
    reason === 'hull'
      ? 'The hull gave out among the rocks and radiation. The log buoy drifts on without the Lark.'
      : reason === 'days'
        ? 'Day ' + ECONOMY.dayLimit + ' came and the Veil closed over the uncharted worlds. The charter lapses, unfinished.'
        : 'Tanks dry and no drift left to ride, the Lark slows to a stop between the stars, her log unfinished.';
}

function damage(amount, what) {
  state.hull -= amount;
  state.shake = Math.min(9, state.shake + 5);
  if (state.time - state.lastHitLog > 4) {
    state.lastHitLog = state.time;
    panel.log(state.days, what + ' Hull at ' + Math.max(0, Math.round(state.hull)) + '.', 'bad');
  }
  if (state.hull <= 0) lose('hull');
}

function step(dt) {
  const s = state.ship;
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 14);

  // particles drift and die whether or not the game is live
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.screen !== 'play' || state.paused) return;

  state.days += dt * ECONOMY.daysPerSecond;
  if (state.days >= ECONOMY.dayLimit) {
    lose('days');
    return;
  }

  // --- flying
  const turn = turnHeld(input);
  s.angle += turn * SHIP.turnRate * dt;
  s.thrusting = thrustHeld(input) && state.fuel > 0;
  s.retro = retroHeld(input) && state.fuel > 0;
  const burn = state.upgrades.sails ? 0.65 : 1;
  if (s.thrusting) {
    s.vx += Math.cos(s.angle) * SHIP.thrustAccel * dt;
    s.vy += Math.sin(s.angle) * SHIP.thrustAccel * dt;
    state.fuel = Math.max(0, state.fuel - ECONOMY.thrustBurn * burn * dt);
    spawnExhaust(3);
  }
  if (s.retro) {
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > 1) {
      const cut = Math.min(sp, SHIP.retroAccel * dt);
      s.vx -= (s.vx / sp) * cut;
      s.vy -= (s.vy / sp) * cut;
      state.fuel = Math.max(0, state.fuel - ECONOMY.retroBurn * burn * dt);
    }
  }

  // --- gravity wells bend the course
  for (const b of state.world.bodies) {
    if (b.kind === 'derelict' || b.kind === 'relic') continue;
    const dx = b.x - s.x;
    const dy = b.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d < PHYSICS.gravityRadius && d > 1) {
      const a = Math.min(120, (PHYSICS.gravityStrength * (b.radius / 26)) / d);
      s.vx += (dx / d) * a * dt;
      s.vy += (dy / d) * a * dt;
    }
  }

  s.x += s.vx * dt;
  s.y += s.vy * dt;

  // the Veil itself pushes back at the chart's edge
  if (s.x < 40) { s.x = 40; s.vx = Math.abs(s.vx) * 0.5; }
  if (s.y < 40) { s.y = 40; s.vy = Math.abs(s.vy) * 0.5; }
  if (s.x > WORLD_W - 40) { s.x = WORLD_W - 40; s.vx = -Math.abs(s.vx) * 0.5; }
  if (s.y > WORLD_H - 40) { s.y = WORLD_H - 40; s.vy = -Math.abs(s.vy) * 0.5; }

  collide();

  // --- scan pulse
  if (state.scan) {
    const scan = state.scan;
    scan.r += 460 * dt;
    for (const b of state.world.bodies) {
      const d = Math.hypot(s.x - b.x, s.y - b.y);
      if (!b.revealed && d <= scan.r && !scan.seen.has(b.id)) {
        scan.seen.add(b.id);
        b.revealed = true;
        const kindLabel = b.kind === 'derelict' ? 'a derelict wreck' : b.kind === 'relic' ? 'an echo relic' : KINDS[b.kind].label;
        panel.log(state.days, 'Scan: ' + b.name + ' \u2014 ' + kindLabel + (b.prime ? ' \u2605 PRIME WORLD' : '') + '.', b.prime ? 'find' : '');
        if (b.prime) showBanner('SCAN \u2014 \u2605 PRIME WORLD FOUND', b.name + ', a ' + KINDS[b.kind].label + '. Lay a course and survey it.', '#ffcf5c', 3.6);
      }
    }
    if (scan.r >= scan.maxR) state.scan = null;
  }

  // --- surveying
  const orb = orbitBody();
  if (state.surveying) {
    if (orb !== state.surveying.body) {
      panel.log(state.days, 'Survey of ' + state.surveying.body.name + ' broken off \u2014 the ship left orbit.', 'bad');
      state.surveying = null;
    } else {
      state.surveying.t += dt;
      if (state.surveying.t >= state.surveying.need) {
        const body = state.surveying.body;
        state.surveying = null;
        completeSurvey(body);
      }
    }
  }

  // --- prompt line
  if (state.surveying) {
    state.prompt = 'SURVEYING ' + state.surveying.body.name + ' \u2014 ' + Math.round((state.surveying.t / state.surveying.need) * 100) + '%';
  } else if (orb && !orb.surveyed) {
    state.prompt = 'IN ORBIT \u2014 press F to survey ' + orb.name;
  } else if (orb && orb.surveyed) {
    state.prompt = 'Orbiting charted ' + orb.name;
  } else if (state.fuel <= 0) {
    state.prompt = 'TANKS DRY \u2014 ride the drift into an orbit, or be lost';
  } else {
    state.prompt = '';
  }

  // --- adrift with dry tanks
  const speed = Math.hypot(s.vx, s.vy);
  if (state.fuel <= 0 && speed < 5 && !orb) {
    state.driftTimer += dt;
    if (state.driftTimer > 3) lose('adrift');
  } else {
    state.driftTimer = 0;
  }
}

function spawnExhaust(n) {
  const s = state.ship;
  for (let i = 0; i < n; i++) {
    const back = s.angle + Math.PI + (Math.random() - 0.5) * 0.5;
    state.particles.push({
      x: s.x + Math.cos(s.angle) * -11,
      y: s.y + Math.sin(s.angle) * -11,
      vx: s.vx + Math.cos(back) * 60,
      vy: s.vy + Math.sin(back) * 60,
      life: 0.55,
      maxLife: 0.55,
      color: Math.random() < 0.4 ? '#ffd166' : '#ff9f43',
      size: 2 + Math.random() * 2.4,
    });
  }
}

function collide() {
  const s = state.ship;
  for (const b of state.world.bodies) {
    const dx = s.x - b.x;
    const dy = s.y - b.y;
    const d = Math.hypot(dx, dy);
    const min = b.radius + SHIP.radius - 2;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      s.x = b.x + nx * min;
      s.y = b.y + ny * min;
      const vn = s.vx * nx + s.vy * ny;
      if (vn < 0) {
        s.vx -= 1.5 * vn * nx;
        s.vy -= 1.5 * vn * ny;
        if (-vn > 95 && b.kind !== 'derelict' && b.kind !== 'relic') {
          damage(PHYSICS.planetHitDamage, 'Struck ' + b.name + ' at speed.');
        }
      }
    }
  }
  for (const rock of state.world.asteroids) {
    const dx = s.x - rock.x;
    const dy = s.y - rock.y;
    const d = Math.hypot(dx, dy);
    const min = rock.radius + SHIP.radius - 3;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      s.x = rock.x + nx * min;
      s.y = rock.y + ny * min;
      const vn = s.vx * nx + s.vy * ny;
      if (vn < 0) {
        s.vx -= 1.6 * vn * nx;
        s.vy -= 1.6 * vn * ny;
        damage(PHYSICS.asteroidDamage, 'Asteroid strike in the Shatterbelt.');
        if (state.screen !== 'play') return;
      }
    }
  }
}

function handlePresses() {
  const scr = state.screen;
  if (input.wasPressed('Enter')) {
    if (scr === 'title') startGame();
    else if (scr === 'howto') state.screen = state.started ? 'play' : 'title';
    else if (scr === 'win' || scr === 'lose') {
      state = newGame(state.world.seed + 1);
      panel.reset();
      startGame();
    }
  }
  if (input.wasPressed('KeyH')) {
    if (scr === 'title' || scr === 'play') state.screen = 'howto';
    else if (scr === 'howto') state.screen = state.started ? 'play' : 'title';
  }
  if (input.wasPressed('Escape') && scr === 'howto') {
    state.screen = state.started ? 'play' : 'title';
  }
  if (scr === 'play') {
    if (input.wasPressed('KeyP')) state.paused = !state.paused;
    if (!state.paused) {
      if (input.wasPressed('KeyE')) doScan();
      if (input.wasPressed('KeyF')) trySurvey();
    }
  }
}

function onCanvasClick(px, py) {
  if (!state || state.screen !== 'play') return;
  const wx = px + state.camX;
  const wy = py + state.camY;
  let best = null;
  let bestD = 1e9;
  for (const b of state.world.bodies) {
    const d = Math.hypot(wx - b.x, wy - b.y);
    if (d < Math.max(42, b.radius + 18) && d < bestD) {
      bestD = d;
      best = b;
    }
  }
  state.target = best === state.target ? null : best;
  panel.setTarget(state);
}

const input = createInput(canvas, onCanvasClick);

function frame(now) {
  const dt = Math.min(0.033, (now - lastNow) / 1000 || 0.016);
  lastNow = now;
  if (!shotMode) {
    handlePresses();
    step(dt);
  }
  if (state.paused) state.prompt = 'PAUSED \u2014 P to resume';
  drawScene(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'howto') drawHowTo(ctx, state);
  else if (state.screen === 'win' || state.screen === 'lose') drawEnd(ctx, state);
  panel.setResources(state);
  if (state.screen === 'play') panel.setTarget(state);
  input.endFrame();
  requestAnimationFrame(frame);
}

let lastNow = performance.now();

// ---- boot: a ?seed picks the expanse, a ?shot stages a screenshot scene
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
state = newGame(seed);
shotMode = params.get('shot');
if (shotMode) {
  applyShot(state, panel, shotMode);
}
requestAnimationFrame(frame);
