// Credits economy: earn credits from race results, spend them in the
// garage between races on engine, tires and boost. Nothing here touches
// real money; credits live for the session only.

export const UPGRADES = [
  { id: 'engine', name: 'Engine',  desc: '+top speed',  max: 3, cost: [120, 260, 480] },
  { id: 'tires',  name: 'Tires',   desc: '+grip, less slide', max: 3, cost: [100, 220, 420] },
  { id: 'boost',  name: 'Boost',   desc: '+nitro power', max: 3, cost: [110, 240, 450] },
];

export function newGarage() {
  return { credits: 150, levels: { engine: 0, tires: 0, boost: 0 }, racesWon: 0, racesRun: 0 };
}

// Credits for a finish: base by position, plus a lap-time bonus.
export function creditsForFinish(position, bestLap, trackPar) {
  const base = [300, 220, 170, 130, 100, 80][position - 1] ?? 60;
  const bonus = bestLap > 0 && bestLap < trackPar ? 60 : 0;
  return base + bonus;
}

export function upgradeCost(garage, id) {
  const def = UPGRADES.find((u) => u.id === id);
  const level = garage.levels[id] || 0;
  if (!def || level >= def.max) return null;
  return def.cost[level];
}

export function buyUpgrade(garage, id) {
  const cost = upgradeCost(garage, id);
  if (cost === null || garage.credits < cost) return false;
  garage.credits -= cost;
  garage.levels[id] += 1;
  return true;
}

// Effective car modifiers for the player after upgrades + weather grip.
export function playerMods(garage, track) {
  const engine = garage.levels.engine || 0;
  const tires = garage.levels.tires || 0;
  const boost = garage.levels.boost || 0;
  return {
    top: 332 * (1 + engine * 0.05),
    accel: 250 * (1 + engine * 0.04),
    grip: track.grip * (1 + tires * 0.07),
    nitroPower: 1 + boost * 0.12,
  };
}

// Rival modifiers: weather grip only, plus the AI rubber-band value.
export function rivalMods(def, track, band) {
  return {
    top: def.top * (1 + band),
    accel: def.accel * (1 + band * 0.5),
    grip: track.grip * def.grip,
    nitroPower: 1,
  };
}
