// DRIFTWARD — the ship's panel: the DOM half of the interface. It owns the
// resource gauges, the star-day clock, the charter counter, the nav-target
// card, the salvaged-fittings list and the ship's log, and keeps them in
// step with the game state the canvas half flies by.

import { ECONOMY } from './config.js';
import { KINDS } from './world.js';

const el = (id) => document.getElementById(id);

export function createPanel() {
  const fuelFill = el('fuelFill');
  const fuelValue = el('fuelValue');
  const fuelGauge = el('fuelGauge');
  const hullFill = el('hullFill');
  const hullValue = el('hullValue');
  const hullGauge = el('hullGauge');
  const dataValue = el('dataValue');
  const charter = el('charter');
  const dayclock = el('dayclock');
  const targetCard = el('targetCard');
  const upgradesList = el('upgradesList');
  const logList = el('log');

  function setResources(state) {
    const fuelPct = Math.max(0, Math.min(100, state.fuel));
    fuelFill.style.width = fuelPct + '%';
    fuelValue.textContent = String(Math.max(0, Math.round(state.fuel)));
    fuelGauge.classList.toggle('low', state.fuel < 22);
    const hullPct = Math.max(0, (state.hull / state.hullMax) * 100);
    hullFill.style.width = hullPct + '%';
    hullValue.textContent = String(Math.max(0, Math.round(state.hull)));
    hullGauge.classList.toggle('low', state.hull < 30);
    dataValue.textContent = String(state.data);
    charter.innerHTML = 'PRIME WORLDS <b>' + state.primesDone + ' / ' + ECONOMY.primeWorlds + '</b>';
    const daysLeft = Math.max(0, ECONOMY.dayLimit - state.days);
    dayclock.innerHTML = 'STAR-DAY <b>' + Math.floor(state.days) + ' / ' + ECONOMY.dayLimit + '</b>';
    dayclock.classList.toggle('low', daysLeft < 10);
  }

  function setTarget(state) {
    const t = state.target;
    if (!t) {
      targetCard.innerHTML = '<span class="none">Click a world on the chart to lay a course.<br>The line prices the trip in fuel before you burn.</span>';
      return;
    }
    const dist = Math.round(Math.hypot(state.ship.x - t.x, state.ship.y - t.y));
    const est = Math.max(1, Math.round(dist / 46));
    const name = t.revealed || t.surveyed ? t.name : '? Uncharted body';
    const kind = t.kind === 'derelict' ? 'Derelict wreck' : t.kind === 'relic' ? 'Echo relic' : t.revealed || t.surveyed ? KINDS[t.kind].label : 'unknown until scanned';
    const status = t.surveyed ? 'charted \u2713' : t.prime && t.revealed ? '\u2605 PRIME WORLD' : t.revealed ? 'scanned' : 'unscanned';
    targetCard.innerHTML =
      '<div class="tname">' + name + '</div>' +
      '<div class="tkind">' + kind + ' \u00b7 ' + status + '</div>' +
      '<div class="trow"><span>Distance</span><b>' + dist + ' km\u00b7k</b></div>' +
      '<div class="trow"><span>Trip estimate</span><b>\u2248 ' + est + ' fuel</b></div>';
  }

  function setUpgrades(state) {
    const names = [];
    if (state.upgrades.lens) names.push('Long-Lens Scanner');
    if (state.upgrades.sails) names.push('Ion Sail Rig');
    if (state.upgrades.plate) names.push('Plated Hull');
    upgradesList.innerHTML = names.length
      ? names.map((n) => '<span class="fitted">\u2713 ' + n + '</span>').join('<br>')
      : 'None fitted yet. Derelicts drift in the Veil.';
  }

  function log(day, text, cls) {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    const stamp = document.createElement('span');
    stamp.className = 'lday';
    stamp.textContent = 'D' + Math.max(0, Math.floor(day));
    li.appendChild(stamp);
    li.appendChild(document.createTextNode(text));
    logList.prepend(li);
    while (logList.children.length > 7) logList.removeChild(logList.lastChild);
  }

  function reset() {
    logList.innerHTML = '';
    upgradesList.textContent = 'None fitted yet. Derelicts drift in the Veil.';
  }

  return { setResources, setTarget, setUpgrades, log, reset };
}
