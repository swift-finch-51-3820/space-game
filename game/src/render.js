// DRIFTWARD — everything the canvas draws: the expanse (nebula, stars,
// the Veil at the edges), worlds and wrecks, the ship with its thrust and
// drift, scan pulses, the course line, the discovery banner, the minimap,
// and the title / how-to / end screens laid over the map.

import { MAP_W, MAP_H, WORLD_W, WORLD_H, COLORS, PHYSICS } from './config.js';
import { KINDS } from './world.js';
import { makeRng } from './random.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function computeCamera(state) {
  state.camX = clamp(state.ship.x - MAP_W / 2, 0, WORLD_W - MAP_W);
  state.camY = clamp(state.ship.y - MAP_H / 2, 0, WORLD_H - MAP_H);
}

// ---- the expanse -------------------------------------------------------

function drawBackground(ctx, state) {
  ctx.fillStyle = COLORS.spaceDeep;
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  const { camX, camY } = state;
  for (const n of state.world.nebulae) {
    const x = n.x - camX * 0.92;
    const y = n.y - camY * 0.92;
    if (x < -n.r || y < -n.r || x > MAP_W + n.r || y > MAP_H + n.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, n.hue + '55');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x - n.r, y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of state.world.stars) {
    const x = s.x - camX;
    const y = s.y - camY;
    if (x < -4 || y < -4 || x > MAP_W + 4 || y > MAP_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(state.time * 1.7 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.r > 1.4 ? COLORS.starBright : COLORS.starDim;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The Veil: fog banks closing the charted region at the world's edges.
  ctx.fillStyle = COLORS.veilSoft;
  const left = -camX;
  const top = -camY;
  ctx.fillRect(left, top, 130, WORLD_H);
  ctx.fillRect(left + WORLD_W - 130, top, 130, WORLD_H);
  ctx.fillRect(left, top, WORLD_W, 110);
  ctx.fillRect(left, top + WORLD_H - 110, WORLD_W, 110);
  ctx.strokeStyle = 'rgba(140, 110, 220, 0.35)';
  ctx.setLineDash([8, 8]);
  ctx.strokeRect(left + 6, top + 6, WORLD_W - 12, WORLD_H - 12);
  ctx.setLineDash([]);
}

function drawAnchorage(ctx, state) {
  const a = state.world.anchorage;
  const x = a.x - state.camX;
  const y = a.y - state.camY;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#9fb6dd';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + state.time * 0.15;
    ctx.moveTo(Math.cos(ang) * 10, Math.sin(ang) * 10);
    ctx.lineTo(Math.cos(ang) * 24, Math.sin(ang) * 24);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  label(ctx, x, y - 34, a.name, '#9fb6dd', 11);
}

function drawAsteroids(ctx, state) {
  for (const rock of state.world.asteroids) {
    const x = rock.x - state.camX;
    const y = rock.y - state.camY;
    if (x < -30 || y < -30 || x > MAP_W + 30 || y > MAP_H + 30) continue;
    const rng = makeRng(rock.seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.spin + state.time * 0.02);
    ctx.fillStyle = '#7a6a58';
    ctx.strokeStyle = '#a08a6e';
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const r = rock.radius * (0.72 + rng() * 0.5);
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ---- bodies ------------------------------------------------------------

function drawPlanetSurface(ctx, body) {
  const [light, dark] = KINDS[body.kind].colors;
  const g = ctx.createRadialGradient(-body.radius * 0.35, -body.radius * 0.35, body.radius * 0.15, 0, 0, body.radius);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
  ctx.fill();
  const rng = makeRng(body.seed);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
  ctx.clip();
  if (body.kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, body.radius * 1.5, body.radius * 0.42, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(rand(rng, body.radius), rand(rng, body.radius), 2 + rng() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (body.kind === 'ember') {
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = 'rgba(255, 120, 40, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const y0 = rand(rng, body.radius);
      ctx.moveTo(-body.radius, y0);
      ctx.bezierCurveTo(-body.radius * 0.3, y0 + rand(rng, 12), body.radius * 0.3, y0 - rand(rng, 12), body.radius, y0 + rand(rng, 8));
      ctx.stroke();
    }
  } else if (body.kind === 'crystal') {
    for (let i = 0; i < 6; i++) {
      const x0 = rand(rng, body.radius);
      const y0 = rand(rng, body.radius);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(x0, y0 - 7);
      ctx.lineTo(x0 + 3.4, y0 + 4);
      ctx.lineTo(x0 - 3.4, y0 + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // verdant, ocean, barren: soft patches and craters
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = body.kind === 'barren' ? 'rgba(60,45,30,0.35)' : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(rand(rng, body.radius * 0.8), rand(rng, body.radius * 0.8), 2.5 + rng() * 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function rand(rng, half) {
  return (rng() * 2 - 1) * half;
}

function label(ctx, x, y, text, color, size) {
  ctx.font = `600 ${size}px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
  const w = ctx.measureText(text).width;
  ctx.fillRect(x - w / 2 - 5, y - size + 1, w + 10, size + 6);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 3);
}

function drawBody(ctx, state, body) {
  const x = body.x - state.camX;
  const y = body.y - state.camY;
  if (x < -90 || y < -90 || x > MAP_W + 90 || y > MAP_H + 90) return;
  const ship = state.ship;
  const dist = Math.hypot(ship.x - body.x, ship.y - body.y);
  const orbitR = body.radius + PHYSICS.orbitPad;

  if (body.kind === 'derelict' || body.kind === 'relic') {
    ctx.save();
    ctx.translate(x, y);
    if (body.kind === 'derelict') {
      ctx.rotate(0.6 + state.time * 0.03);
      ctx.fillStyle = body.surveyed ? '#5a6678' : '#aeb9c9';
      ctx.fillRect(-13, -4, 26, 8);
      ctx.fillStyle = '#7e8ca1';
      ctx.fillRect(-4, -9, 8, 18);
    } else {
      ctx.rotate(state.time * 0.25);
      ctx.strokeStyle = body.surveyed ? '#5a6678' : '#5ee6ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 6);
      ctx.lineTo(-9, 6);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#5ee6ff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // orbit ring, lit when the ship is close enough to use it
    if (!body.surveyed && dist < orbitR + 190) {
      ctx.strokeStyle = dist <= orbitR ? 'rgba(109, 255, 168, 0.85)' : 'rgba(160, 190, 235, 0.30)';
      ctx.lineWidth = dist <= orbitR ? 2 : 1.2;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.arc(x, y, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.save();
    ctx.translate(x, y);
    drawPlanetSurface(ctx, body);
    ctx.restore();
    if (body.prime && body.revealed) {
      ctx.strokeStyle = COLORS.prime;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, y, body.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (body.surveyed) {
      ctx.fillStyle = COLORS.good;
      ctx.font = "700 17px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText('\u2713', x + body.radius * 0.72, y - body.radius * 0.6);
    }
  }

  // names and tags
  if (body.revealed || body.surveyed) {
    const kindLabel = body.kind === 'derelict' || body.kind === 'relic' ? '' : KINDS[body.kind].label;
    const tag = body.prime && body.revealed ? ' \u2605 PRIME' : '';
    label(ctx, x, y - body.radius - 16, body.name + tag, body.prime && body.revealed ? COLORS.prime : '#cfe0f7', 12);
    if (kindLabel) label(ctx, x, y + body.radius + 18, kindLabel + (body.surveyed ? ' \u00b7 charted' : ''), '#8fa3c7', 10.5);
  } else {
    label(ctx, x, y - body.radius - 14, '? uncharted', '#7286a8', 11);
  }
}

// ---- ship, effects, course ---------------------------------------------

function drawCourse(ctx, state) {
  const t = state.target;
  if (!t || state.screen !== 'play') return;
  const sx = state.ship.x - state.camX;
  const sy = state.ship.y - state.camY;
  const tx = t.x - state.camX;
  const ty = t.y - state.camY;
  ctx.strokeStyle = COLORS.course;
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([3, 9]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = COLORS.course;
  ctx.beginPath();
  ctx.arc(tx, ty, t.radius + 13 + Math.sin(state.time * 3) * 2, 0, Math.PI * 2);
  ctx.stroke();
}

function drawScan(ctx, state) {
  if (!state.scan) return;
  const sx = state.ship.x - state.camX;
  const sy = state.ship.y - state.camY;
  const r = state.scan.r;
  ctx.strokeStyle = COLORS.scan;
  ctx.globalAlpha = Math.max(0, 0.75 * (1 - r / state.scan.maxR));
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha *= 0.4;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawShip(ctx, state) {
  const s = state.ship;
  const x = s.x - state.camX;
  const y = s.y - state.camY;
  // exhaust particles first, under the hull
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - state.camX, p.y - state.camY, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle);
  if (s.thrusting) {
    const flick = 13 + Math.sin(state.time * 42) * 4 + Math.random() * 3;
    const fg = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
    fg.addColorStop(0, '#fff3c4');
    fg.addColorStop(0.35, COLORS.flame);
    fg.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-9, 4.6);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-9, -4.6);
    ctx.closePath();
    ctx.fill();
  }
  if (s.retro) {
    ctx.fillStyle = 'rgba(140, 220, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(11, 5);
    ctx.lineTo(17, 2.4);
    ctx.lineTo(17, 7.6);
    ctx.closePath();
    ctx.moveTo(11, -5);
    ctx.lineTo(17, -2.4);
    ctx.lineTo(17, -7.6);
    ctx.closePath();
    ctx.fill();
  }
  // the Meridian Lark: a white dart with gold fins, known at a glance
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-13, 10);
  ctx.lineTo(-9, 3);
  ctx.closePath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-13, -10);
  ctx.lineTo(-9, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shipBody;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(2, 5.4);
  ctx.lineTo(-10, 5.4);
  ctx.lineTo(-13, 0);
  ctx.lineTo(-10, -5.4);
  ctx.lineTo(2, -5.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#274b73';
  ctx.beginPath();
  ctx.arc(5, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b || state.time > b.until) return;
  const alpha = Math.min(1, (b.until - state.time) / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = 560;
  const h = 64;
  const x = (MAP_W - w) / 2;
  const y = 16;
  ctx.fillStyle = 'rgba(8, 16, 34, 0.92)';
  ctx.strokeStyle = b.color;
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = b.color;
  ctx.font = "700 16px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(b.title, MAP_W / 2, y + 25);
  ctx.fillStyle = COLORS.ink;
  ctx.font = "13px 'Segoe UI', system-ui, sans-serif";
  wrapText(ctx, b.text, MAP_W / 2, y + 46, w - 36, 15, 1);
  ctx.restore();
}

function drawPrompt(ctx, state) {
  if (!state.prompt || state.banner) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = "700 16px 'Segoe UI', system-ui, sans-serif";
  const w = ctx.measureText(state.prompt).width + 30;
  ctx.fillStyle = 'rgba(8, 16, 34, 0.85)';
  roundRect(ctx, (MAP_W - w) / 2, MAP_H - 52, w, 32, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.good;
  ctx.fillText(state.prompt, MAP_W / 2, MAP_H - 31);
  ctx.restore();
}

function drawMinimap(ctx, state) {
  const w = 168;
  const h = 105;
  const x = 12;
  const y = MAP_H - h - 12;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 24, 0.82)';
  ctx.strokeStyle = 'rgba(120, 150, 200, 0.4)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  for (const b of state.world.bodies) {
    if (b.kind === 'derelict' || b.kind === 'relic') continue;
    ctx.fillStyle = b.surveyed ? '#6dffa8' : b.prime && b.revealed ? COLORS.prime : b.revealed ? '#cfe0f7' : '#54678a';
    ctx.beginPath();
    ctx.arc(x + b.x * sx, y + b.y * sy, b.prime ? 3 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * sx, y + state.ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x + state.camX * sx, y + state.camY * sy, MAP_W * sx, MAP_H * sy);
  ctx.fillStyle = '#8fa3c7';
  ctx.font = "600 9.5px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('THE VEILED EXPANSE', x + 7, y + 13);
  ctx.restore();
}

export function drawScene(ctx, state) {
  computeCamera(state);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  drawCourse(ctx, state);
  drawAnchorage(ctx, state);
  drawAsteroids(ctx, state);
  for (const b of state.world.bodies) drawBody(ctx, state, b);
  drawScan(ctx, state);
  drawShip(ctx, state);
  ctx.restore();
  drawMinimap(ctx, state);
  drawBanner(ctx, state);
  drawPrompt(ctx, state);
}

// ---- overlay screens ----------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  return lines.length;
}

function dimMap(ctx) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.66)';
  ctx.fillRect(0, 0, MAP_W, MAP_H);
}

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 14, 30, 0.94)';
  ctx.strokeStyle = 'rgba(120, 160, 230, 0.45)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

export function drawTitle(ctx, state) {
  dimMap(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.prime;
  ctx.font = "800 64px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText('D R I F T W A R D', MAP_W / 2, 168);
  ctx.fillStyle = COLORS.ink;
  ctx.font = "19px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText('Chart the Veiled Expanse before the fog closes over it.', MAP_W / 2, 208);
  ctx.fillStyle = '#9fb6dd';
  ctx.font = "15.5px 'Segoe UI', system-ui, sans-serif";
  wrapText(ctx, 'You fly the survey ship Meridian Lark. Five Prime Worlds hide in the Veil \u2014 burn fuel to reach them, scan to learn what they are, and survey every one before your 60 star-days run out. The discoveries you make will change where you fly next.', MAP_W / 2, 262, 640, 23, 3);
  ctx.fillStyle = COLORS.good;
  ctx.font = "700 21px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText('ENTER \u2014 launch        H \u2014 how to fly', MAP_W / 2, 420);
  ctx.fillStyle = '#7286a8';
  ctx.font = "13px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText('an original survey game \u00b7 keyboard and mouse \u00b7 no network, no mercy from the drift', MAP_W / 2, 470);
}

export function drawHowTo(ctx, state) {
  dimMap(ctx);
  panelBox(ctx, 66, 42, MAP_W - 132, MAP_H - 84);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.prime;
  ctx.font = "800 30px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText('HOW TO FLY THE LARK', MAP_W / 2, 92);
  const rows = [
    ['THE CHARTER', 'Survey all 5 \u2605 PRIME WORLDS before day 60. Surveying pays DATA; the log on the right keeps every find.'],
    ['FLY', 'A / D or \u2190 \u2192 turn \u00b7 W or \u2191 thrust \u00b7 S or \u2193 retro-brake. Space has no brakes of its own: you drift, and every burn costs FUEL.'],
    ['GRAVITY', 'Worlds pull. Skim a planet to slingshot for free speed \u2014 or meet it at speed and pay HULL.'],
    ['SCAN  \u00b7  E', 'A scan pulse (3 fuel) reveals what the ? blips are. Long-Lens salvage widens it.'],
    ['SURVEY  \u00b7  F', 'Settle into a world\u2019s dashed orbit ring, slow down, then survey: 2 star-days per world.'],
    ['NAV  \u00b7  mouse', 'Click any world to lay a course: the line shows distance and the fuel the trip should take.'],
    ['FINDS CHANGE THE ROUTE', 'Ice giants refill your tanks. Echo relics sing out a hidden Prime World. Derelicts carry upgrades. Ember worlds pay rich data and scorch the hull.'],
    ['LOSE', 'Hull gone, days gone, or fuel gone with no drift left to save you: the Veil keeps the ship.'],
  ];
  let y = 130;
  ctx.textAlign = 'left';
  for (const [head, body] of rows) {
    ctx.fillStyle = COLORS.scan;
    ctx.font = "700 14.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(head, 108, y);
    ctx.fillStyle = COLORS.ink;
    ctx.font = "14.5px 'Segoe UI', system-ui, sans-serif";
    wrapTextLeft(ctx, body, 108, y + 19, MAP_W - 216, 18, 2);
    y += 51;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.good;
  ctx.font = "700 17px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText('ENTER \u2014 launch        ESC / H \u2014 back', MAP_W / 2, MAP_H - 60);
}

function wrapTextLeft(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
}

export function drawEnd(ctx, state) {
  dimMap(ctx);
  panelBox(ctx, 146, 92, MAP_W - 292, MAP_H - 184);
  ctx.textAlign = 'center';
  const won = state.screen === 'win';
  ctx.fillStyle = won ? COLORS.good : COLORS.bad;
  ctx.font = "800 37px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(won ? 'THE EXPANSE IS CHARTED' : 'THE VEIL KEEPS THE LARK', MAP_W / 2, 168);
  ctx.fillStyle = COLORS.ink;
  ctx.font = "16px 'Segoe UI', system-ui, sans-serif";
  wrapText(ctx, state.endText, MAP_W / 2, 204, MAP_W - 380, 22, 2);
  const stats = [
    ['Prime Worlds charted', state.primesDone + ' / 5'],
    ['Discoveries logged', String(state.discoveries)],
    ['Data brought home', String(state.data)],
    ['Star-days flown', state.days.toFixed(0) + ' / 60'],
    ['Fuel remaining', Math.max(0, Math.round(state.fuel))],
    ['Hull remaining', Math.max(0, Math.round(state.hull))],
  ];
  let y = 268;
  for (const [k, v] of stats) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fb6dd';
    ctx.font = "15.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(k, MAP_W / 2 - 14, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = "700 15.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(v, MAP_W / 2 + 14, y);
    y += 30;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.good;
  ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText('ENTER \u2014 fly a new expanse (new seed)', MAP_W / 2, y + 26);
}
