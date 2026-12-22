window.AI_REGISTRY = {};
window.AI_ORDER = [];

function registerAI(aiDef) {
  window.AI_REGISTRY[aiDef.id] = aiDef;
  if (!window.AI_ORDER.includes(aiDef.id)) {
    window.AI_ORDER.push(aiDef.id);
  }
}

function getAI(aiId) {
  return window.AI_REGISTRY[aiId] || window.AI_REGISTRY[window.AI_ORDER[0]];
}

// Per-side rolling memory of opponent habits, ammo usage, and ETA wave staging
const aiMemory = [
  {
    lastFrame: -1,
    seenIds: new Set(),
    recentTypes: [],
    counts: [0, 0, 0, 0, 0],
    ammoUsed: [0, 0, 0, 0],
    lastEnemyCd: 0,
    stalemateFrames: 0,
    stagingWave: false,
    waveAnchorX: null
  },
  {
    lastFrame: -1,
    seenIds: new Set(),
    recentTypes: [],
    counts: [0, 0, 0, 0, 0],
    ammoUsed: [0, 0, 0, 0],
    lastEnemyCd: 0,
    stalemateFrames: 0,
    stagingWave: false,
    waveAnchorX: null
  }
];

function updateOpponentMemory(api, side) {
  const mem = aiMemory[side];
  if (api.frameCount < mem.lastFrame || api.frameCount < 15) {
    mem.seenIds.clear();
    mem.recentTypes = [];
    mem.counts = [0, 0, 0, 0, 0];
    mem.ammoUsed = [0, 0, 0, 0];
    mem.lastEnemyCd = 0;
    mem.stalemateFrames = 0;
    mem.stagingWave = false;
    mem.waveAnchorX = null;
  }
  mem.lastFrame = api.frameCount;

  const enemySide = 1 - side;

  for (const u of api.units) {
    if (u.side === enemySide) {
      if (!u._aiTag) u._aiTag = Math.random();
      if (!mem.seenIds.has(u._aiTag)) {
        mem.seenIds.add(u._aiTag);
        if (u.type >= 0 && u.type <= 4) {
          mem.counts[u.type]++;
          mem.recentTypes.push(u.type);
          if (mem.recentTypes.length > 8) mem.recentTypes.shift();
        }
      }
    }
  }

  const enemyTurret = api.towers[enemySide];
  if (enemyTurret && enemyTurret.cooldown > mem.lastEnemyCd) {
    const aIdx = enemyTurret.ammo || 0;
    if (aIdx >= 0 && aIdx <= 3) mem.ammoUsed[aIdx]++;
  }
  if (enemyTurret) mem.lastEnemyCd = enemyTurret.cooldown;

  const activeMidUnits = api.units.filter(u => Math.abs(u.x - 200) < 65).length;
  if (activeMidUnits >= 2) mem.stalemateFrames++;
  else mem.stalemateFrames = Math.max(0, mem.stalemateFrames - 2);

  const win = mem.recentTypes;
  const winLen = win.length;
  const enemySlot3IsRanged = Boolean(api.getUnitSpec(enemySide, 3).rangedType);
  const enemyClan = api.sideClans[enemySide] || "knights";

  const recentShield = win.filter(t => t === 2).length;
  const recentRanged = win.filter(t => t === 1 || (t === 3 && enemySlot3IsRanged)).length;
  const recentRush   = win.filter(t => t === 0 || (t === 3 && !enemySlot3IsRanged)).length;
  const recentBoss   = win.filter(t => t === 4).length;

  const totalShots = mem.ammoUsed.reduce((a, b) => a + b, 0);
  const boulderCamper = totalShots >= 3 && (mem.ammoUsed[2] + mem.ammoUsed[1]) / totalShots >= 0.65 && winLen <= 1;

  let dominant = "balanced";
  if (api.frameCount > 190 && (boulderCamper || (winLen === 0 && totalShots >= 3))) {
    dominant = "turret_camper";
  } else if (recentBoss >= 2 || (winLen >= 2 && recentBoss / winLen >= 0.32)) {
    dominant = "boss_hoarder";
  } else if (winLen >= 2 && recentShield / winLen >= 0.38) {
    dominant = "shield_wall";
  } else if (winLen >= 2 && recentRanged / winLen >= 0.40) {
    dominant = "ranged_spam";
  } else if (winLen >= 2 && recentRush / winLen >= 0.50) {
    dominant = "rush_spam";
  }

  return {
    mem,
    dominant,
    enemyClan,
    winLen,
    stalemate: mem.stalemateFrames > 200,
    enemyUsesBoulders: totalShots >= 2 && mem.ammoUsed[2] / totalShots >= 0.38
  };
}

// =========================================================================
// EXACT KINEMATIC BALLISTIC SOLVER (Matches Engine Gravity, Wind & Power)
// =========================================================================
function solveExactBallisticArc(api, side, targetX, targetY, ammoCfg) {
  const t = api.towers[side];
  const isBoulder = ammoCfg.style === "boulder" || ammoCfg.style === "fire_boulder";
  const gravity = isBoulder ? 0.16 : 0.11;
  const speedMult = ammoCfg.speedMult || 1.0;

  const startX = t.x;
  const startY = t.y - 2;
  const dx = targetX - startX;
  const dy = targetY - startY;
  const dist = Math.abs(dx);

  const maxPow = isBoulder ? 8.4 : 7.8;
  const desiredPower = Math.min(maxPow - 0.05, Math.max(3.6, 3.3 + dist * 0.0165));
  const targetLaunchSpeed = desiredPower * speedMult;

  let bestFrames = Math.max(8, Math.min(68, Math.round(dist / Math.max(3.5, targetLaunchSpeed * 0.9))));
  let bestErr = Infinity;

  for (let f = 8; f <= 68; f++) {
    const midFrame = api.frameCount + f * 0.5;
    const wind = api.currentMap === "oasis" ? Math.sin(midFrame * 0.015) * 0.014 : 0;
    const vx = (dx - 0.5 * wind * f * f) / f;
    const vy = (dy - 0.5 * gravity * f * f) / f;
    const reqSpeed = Math.hypot(vx, vy);
    const reqPower = reqSpeed / speedMult;

    if (reqPower >= 3.5 && reqPower <= maxPow) {
      const err = Math.abs(reqPower - desiredPower) + f * 0.016;
      if (err < bestErr) {
        bestErr = err;
        bestFrames = f;
      }
    }
  }

  const midFrame = api.frameCount + bestFrames * 0.5;
  const wind = api.currentMap === "oasis" ? Math.sin(midFrame * 0.015) * 0.014 : 0;
  const reqVx = (dx - 0.5 * wind * bestFrames * bestFrames) / bestFrames;
  const reqVy = (dy - 0.5 * gravity * bestFrames * bestFrames) / bestFrames;

  let angle = Math.atan2(reqVy, reqVx);
  if (side === 0) {
    angle = Math.max(-1.32, Math.min(0.52, angle));
  } else {
    if (angle < 0) angle += Math.PI * 2;
    angle = Math.max(Math.PI - 0.52, Math.min(Math.PI + 1.32, angle));
  }

  const solvedPower = Math.min(maxPow, Math.max(3.5, Math.hypot(reqVx, reqVy) / speedMult));
  return { angle, power: solvedPower, flightFrames: bestFrames };
}

function predictUnitX(api, unit, flightFrames) {
  const unitSide = unit.side;
  const spec = api.getUnitSpec(unitSide, unit.type);
  const advanceDir = unitSide === 0 ? 1 : -1;
  const isHeadingHome = unit.carryingFlag || unit.recoveringOwnFlag || unit.returningHome;
  const moveDir = isHeadingHome ? -advanceDir : advanceDir;

  const oppSide = 1 - unitSide;
  const oppGate = api.gates[oppSide];
  const atOppGate = oppGate.hp > 0 && Math.abs(unit.x - oppGate.x) <= (spec.range + 6);
  const inCombat = !isHeadingHome && ((unit.swingTimer && unit.swingTimer > 0) ||
    api.units.some(other => other.side === oppSide && other.hp > 0 && Math.abs(other.x - unit.x) <= (spec.range + 5)));

  if (inCombat || atOppGate) {
    return unit.x;
  }

  let predX = unit.x + spec.speed * flightFrames * moveDir;
  if (!isHeadingHome && oppGate.hp > 0) {
    if (unitSide === 0) predX = Math.min(predX, oppGate.x - 4);
    else predX = Math.max(predX, oppGate.x + 4);
  }
  return predX;
}

function findBestClusterTarget(api, side, enemyUnits, ammoIdx) {
  const clan = api.getClan(api.sideClans[side]);
  const ammoList = (clan && clan.ammo) ? clan.ammo : [];
  const ammoCfg = ammoList[ammoIdx] || { speedMult: 1.0, style: "bolt" };

  let bestUnit = enemyUnits[0];
  let bestScore = -1;

  for (const u of enemyUnits) {
    const neighbors = enemyUnits.filter(o => Math.abs(o.x - u.x) <= 28);
    const clusterValue = neighbors.reduce((sum, n) => sum + (n.type === 1 || n.type === 3 ? 1.7 : 1.0), 0);
    if (clusterValue > bestScore) {
      bestScore = clusterValue;
      bestUnit = u;
    }
  }

  const firstArc = solveExactBallisticArc(api, side, bestUnit.x, bestUnit.y - 6, ammoCfg);
  const cluster = enemyUnits.filter(o => Math.abs(o.x - bestUnit.x) <= 28);
  const avgPredX = cluster.reduce((sum, o) => sum + predictUnitX(api, o, firstArc.flightFrames), 0) / cluster.length;
  return { x: avgPredX, y: bestUnit.y - 6, count: cluster.length };
}

function aimAndFireBallistic(api, side, targetX, targetY, ammoIdx, jitter, targetUnit = null) {
  const t = api.towers[side];
  if (t.cooldown > 0) return;

  api.selectAmmo(side, ammoIdx);
  const clan = api.getClan(api.sideClans[side]);
  const ammoList = (clan && clan.ammo) ? clan.ammo : [];
  const ammoCfg = ammoList[ammoIdx] || { speedMult: 1.0, style: "bolt" };
  const isBoulder = ammoCfg.style === "boulder" || ammoCfg.style === "fire_boulder";
  const maxPow = isBoulder ? 8.4 : 7.8;

  let finalX = targetX;
  let arc = solveExactBallisticArc(api, side, finalX, targetY, ammoCfg);
  if (targetUnit) {
    finalX = predictUnitX(api, targetUnit, arc.flightFrames);
    arc = solveExactBallisticArc(api, side, finalX, targetY, ammoCfg);
  }

  t.angle = arc.angle + (Math.random() - 0.5) * jitter;
  t.power = Math.min(maxPow, Math.max(3.5, arc.power + (Math.random() - 0.5) * (jitter * 1.6)));
  api.fireCrossbow(side);
}

// =========================================================================
// MID-AIR PROJECTILE INTERCEPTION (Impossible Bot Shield Defense)
// =========================================================================
function findIncomingProjectileIntercept(api, side) {
  const enemySide = 1 - side;
  const t = api.towers[side];
  let bestTarget = null;
  let closestDist = Infinity;

  for (const p of api.projectiles) {
    if (p.fromUnit || p.side !== enemySide) continue;
    const distToTower = Math.abs(p.x - t.x);
    const movingTowardUs = side === 0 ? p.vx < 0 : p.vx > 0;
    if (movingTowardUs && distToTower > 55 && distToTower < 270 && p.y < api.GROUND_Y - 12) {
      const isHeavy = p.ammoCfg && (p.ammoCfg.style === "boulder" || p.ammoCfg.style === "fire_boulder");
      const g = isHeavy ? 0.16 : 0.11;
      const travelTime = Math.max(7, Math.min(20, Math.round(distToTower / 14.5)));
      const predX = p.x + p.vx * travelTime;
      const predY = p.y + p.vy * travelTime + 0.5 * g * travelTime * travelTime;
      if (predY > 8 && predY < api.GROUND_Y - 8 && distToTower < closestDist) {
        closestDist = distToTower;
        bestTarget = { x: predX, y: predY, ammo: 0, unit: null };
      }
    }
  }
  return bestTarget;
}

// =========================================================================
// SPEED & ETA-BASED COMBINED-ARMS WAVE SYNCHRONIZER
// =========================================================================
function getUnitETA(api, side, unit, targetX) {
  const spec = api.getUnitSpec(side, unit.type);
  const dist = Math.max(0, Math.abs(targetX - unit.x));
  return dist / Math.max(0.15, spec.speed);
}

function getSpawnETA(api, side, unitType, targetX) {
  const spawnX = side === 0 ? 78 : api.W - 78;
  const spec = api.getUnitSpec(side, unitType);
  const dist = Math.max(0, Math.abs(targetX - spawnX));
  return dist / Math.max(0.15, spec.speed);
}

function pickSynchronizedWaveUnit(api, side, profile, allowBossSave) {
  const enemySide = 1 - side;
  const food = api.teams[side].food;
  const ownUnits = api.units.filter(u => u.side === side && u.hp > 0);
  const enemyUnits = api.units.filter(u => u.side === enemySide && u.hp > 0);
  const habit = profile ? profile.dominant : "balanced";

  const canAfford = t => api.isTroopAvailable(side, t) && food >= api.getUnitSpec(side, t).food;
  const pickFirstAvailable = list => list.find(t => canAfford(t));

  const clashX = enemyUnits.length > 0
    ? enemyUnits.reduce((acc, u) => (side === 0 ? Math.min(acc, u.x) : Math.max(acc, u.x)), 200)
    : (api.gates[enemySide].hp > 0 ? api.gates[enemySide].x : (side === 0 ? api.W - 70 : 70));

  const frontlineAnchors = ownUnits.filter(u => u.type === 2 || u.type === 4 || (u.type === 0 && !api.getUnitSpec(side, 0).rangedType));
  const backlineSupport = ownUnits.filter(u => u.type === 1 || u.type === 3);

  // CASE A: Slow Tank/Boss anchor is already marching -> Deploy fast support so they arrive TOGETHER!
  if (frontlineAnchors.length > 0) {
    frontlineAnchors.sort((a, b) => (side === 0 ? b.x - a.x : a.x - b.x));
    const leadAnchor = frontlineAnchors[0];
    const anchorETA = getUnitETA(api, side, leadAnchor, clashX);

    let supportPriority = [1, 3, 0];
    if (habit === "shield_wall" || enemyUnits.some(u => u.type === 2 || u.type === 4)) {
      supportPriority = [3, 1, 0];
    } else if (habit === "ranged_spam" || profile.enemyClan === "samurai") {
      supportPriority = [3, 0, 1];
    }

    const bestSupport = pickFirstAvailable(supportPriority);
    if (bestSupport !== undefined) {
      const supportETA = getSpawnETA(api, side, bestSupport, clashX);
      if (anchorETA <= supportETA + 28 || (backlineSupport.length === 0 && anchorETA < 95)) {
        return bestSupport;
      }
      if (food < 34) return null;
    }
  }

  // CASE B: Starting a fresh wave -> Launch slow Vanguard / Boss anchor FIRST!
  if (allowBossSave && api.isTroopAvailable(side, 4) && food >= 24 && food < 38 && enemyUnits.length === 0) {
    return null;
  }

  if (habit === "ranged_spam" || profile.enemyClan === "greeks") {
    return pickFirstAvailable([2, 4, 3, 0]);
  }
  if (habit === "rush_spam" || profile.enemyClan === "samurai") {
    return pickFirstAvailable([2, 0, 3, 4]);
  }
  return pickFirstAvailable([4, 2, 0, 3, 1]);
}

// =========================================================================
// PRECISION CROSSBOW TARGETING (Flag-Escort Safe, Hero-Aware & Room Sniping)
// =========================================================================
function chooseCrossbowTarget(api, side, smartRoomSniping, profile, interceptChance) {
  const enemySide = 1 - side;
  const enemyUnits = api.units.filter(u => u.side === enemySide && u.hp > 0);
  const ownFlag = api.flags[side];
  const habit = profile ? profile.dominant : "balanced";
  const enemyHero = (window.HeroSystem && window.HeroSystem.isHeroActive(enemySide)) ? window.HeroSystem.state[enemySide].hero : null;

  // 1. Enemy Thief Carrying Our Flag -> Immediate Snipe! (Never shoot our own escorting defender!)
  if (ownFlag.carrier && ownFlag.carrier.side === enemySide) {
    const c = ownFlag.carrier;
    const antiCarrierAmmo = (c.type === 2 || c.type === 4) ? 2 : 0;
    return { x: c.x, y: c.y - 6, ammo: antiCarrierAmmo, unit: c };
  }

  // 2. Mid-Air Projectile Interception (Warlord & Impossible Bots)
  if (interceptChance > 0 && (enemyUnits.length === 0 || profile.enemyUsesBoulders || interceptChance >= 0.95)) {
    const intercept = findIncomingProjectileIntercept(api, side);
    if (intercept && Math.random() < interceptChance) return intercept;
  }

  // 3. Protect Our Own Flag Escort or Flag Stealer by Bombarding Chasing Enemies
  const ourFlagRunner = api.units.find(u => u.side === side && u.hp > 0 && (u.carryingFlag || u.recoveringOwnFlag));
  if (ourFlagRunner && enemyUnits.length > 0) {
    const chasers = enemyUnits.filter(e => Math.abs(e.x - ourFlagRunner.x) < 65);
    if (chasers.length > 0) {
      chasers.sort((a, b) => Math.abs(a.x - ourFlagRunner.x) - Math.abs(b.x - ourFlagRunner.x));
      const chaser = chasers[0];
      return { x: chaser.x, y: chaser.y - 7, ammo: chasers.length >= 2 ? 3 : 2, unit: chaser };
    }
  }

  // 4. Active Enemy Hero Focus Fire
  if (enemyHero) {
    const heroAmmo = enemyUnits.length >= 2 ? 3 : 1;
    return { x: enemyHero.x, y: enemyHero.y - 8, ammo: heroAmmo, unit: null };
  }

  // 5. Tactical Troop Bombardment
  if (enemyUnits.length > 0) {
    enemyUnits.sort((a, b) => (side === 0 ? a.x - b.x : b.x - a.x));
    const lead = enemyUnits[0];

    if (profile && profile.stalemate && enemyUnits.length >= 2) {
      const useAmmo = Math.random() < 0.55 ? 1 : 2;
      const cluster = findBestClusterTarget(api, side, enemyUnits, useAmmo);
      return { x: cluster.x, y: cluster.y, ammo: useAmmo, unit: null };
    }

    if ((habit === "ranged_spam" || habit === "shield_wall") && enemyUnits.length >= 2) {
      const backliner = enemyUnits.find(u => u.type === 1 || (u.type === 3 && api.getUnitSpec(enemySide, 3).rangedType));
      if (backliner && Math.random() < 0.82) {
        return { x: backliner.x, y: backliner.y - 7, ammo: 3, unit: backliner };
      }
    }

    if (lead.type === 2 || lead.type === 4 || (lead.type === 3 && lead.hp > 110)) {
      return { x: lead.x, y: lead.y - 7, ammo: 2, unit: lead };
    }

    if (enemyUnits.length >= 2) {
      const cluster = findBestClusterTarget(api, side, enemyUnits, 3);
      if (cluster.count >= 2) {
        return { x: cluster.x, y: cluster.y, ammo: 3, unit: null };
      }
    }

    return { x: lead.x, y: lead.y - 7, ammo: 0, unit: lead };
  }

  // 6. Precision Castle Room Sabotage
  if (smartRoomSniping) {
    const aliveEnemyRooms = api.castleSlots.filter(s => s.side === enemySide && s.alive);
    if (aliveEnemyRooms.length > 0) {
      aliveEnemyRooms.sort((a, b) => {
        const habitBonusA =
          (habit === "turret_camper" && (a.kind === "food" || a.kind === "men")) ? 70 :
          (habit === "shield_wall" && a.unitType === 2) ? 60 :
          (habit === "ranged_spam" && (a.unitType === 1 || a.unitType === 3)) ? 60 :
          (habit === "boss_hoarder" && (a.unitType === 4 || a.kind === "food")) ? 65 :
          (habit === "rush_spam" && (a.unitType === 0 || a.unitType === 3)) ? 55 : 0;

        const habitBonusB =
          (habit === "turret_camper" && (b.kind === "food" || b.kind === "men")) ? 70 :
          (habit === "shield_wall" && b.unitType === 2) ? 60 :
          (habit === "ranged_spam" && (b.unitType === 1 || b.unitType === 3)) ? 60 :
          (habit === "boss_hoarder" && (b.unitType === 4 || b.kind === "food")) ? 65 :
          (habit === "rush_spam" && (b.unitType === 0 || b.unitType === 3)) ? 55 : 0;

        const distScoreA = side === 0 ? (api.W - a.x) * 0.15 : a.x * 0.15;
        const distScoreB = side === 0 ? (api.W - b.x) * 0.15 : b.x * 0.15;
        const scoreA = habitBonusA + (a.unitType === 4 ? 36 : a.kind === "food" ? 30 : a.kind === "men" ? 25 : 10) + distScoreA;
        const scoreB = habitBonusB + (b.unitType === 4 ? 36 : b.kind === "food" ? 30 : b.kind === "men" ? 25 : 10) + distScoreB;
        return scoreB - scoreA;
      });
      const targetRoom = aliveEnemyRooms[0];
      const isUpperWoodFloor = targetRoom.y < api.GROUND_Y - 15;
      return { x: targetRoom.x, y: targetRoom.y - 7, ammo: isUpperWoodFloor && Math.random() < 0.55 ? 1 : 2, unit: null };
    }
  }

  const enemyGate = api.gates[enemySide];
  if (enemyGate.hp > 0) {
    return { x: enemyGate.x, y: api.GROUND_Y - 10, ammo: 2, unit: null };
  }
  const keepX = enemySide === 0 ? 42 : api.W - 42;
  return { x: keepX, y: api.GROUND_Y - 28, ammo: Math.random() < 0.45 ? 1 : 2, unit: null };
}

// =========================================================================
// ADAPTIVE COMBINED-ARMS & FLAG-RECOVERY TROOP COMMANDER
// =========================================================================
function chooseCounterTroop(api, side, allowSavingForBoss, profile, strategicStaging) {
  const enemySide = 1 - side;
  const food = api.teams[side].food;
  const enemyUnits = api.units.filter(u => u.side === enemySide && u.hp > 0);
  const ownUnits = api.units.filter(u => u.side === side && u.hp > 0);
  const habit = profile ? profile.dominant : "balanced";

  const ownHeroActive = window.HeroSystem && window.HeroSystem.isHeroActive(side);
  const enemyHeroActive = window.HeroSystem && window.HeroSystem.isHeroActive(enemySide);
  const ownFlag = api.flags[side];
  const ownFlagStolenOrDropped = (ownFlag.carrier && ownFlag.carrier.side === enemySide) ||
    (ownFlag.carrier === null && Math.abs(ownFlag.x - ownFlag.homeX) > 4);

  const canAfford = t => api.isTroopAvailable(side, t) && food >= api.getUnitSpec(side, t).food;
  const pickFirstAvailable = list => list.find(t => canAfford(t));

  const enemyHasBoss   = enemyUnits.some(u => u.type === 4);
  const enemyHasShield = enemyUnits.some(u => u.type === 2);
  const enemyHasRanged = enemyUnits.some(u => u.type === 1 || (u.type === 3 && api.getUnitSpec(enemySide, 3).rangedType));
  const enemyClose     = enemyUnits.some(u => (side === 0 ? u.x < 195 : u.x > 205));

  const ownHasBoss = ownUnits.some(u => u.type === 4);
  const ownRanged  = ownUnits.filter(u => u.type === 1 || (u.type === 3 && api.getUnitSpec(side, 3).rangedType)).length;
  const ownFront   = ownUnits.filter(u => u.type === 0 || u.type === 2 || u.type === 4 || (u.type === 3 && !api.getUnitSpec(side, 3).rangedType)).length;

  // 1. Flag Rescue & Defense: If our flag is stolen or dropped on the ground, send fast soldiers to recover/escort it!
  if (ownFlagStolenOrDropped || enemyClose || enemyHeroActive) {
    return pickFirstAvailable([3, 0, 2, 1, 4]);
  }

  // 2. Hero Escort Push: When our own Hero is active, flood fast support behind them!
  if (ownHeroActive) {
    return pickFirstAvailable([1, 3, 0, 2]);
  }

  // 3. Boss Escort Synergy: Always pair a Ranged/Support escort behind an active Boss
  if (ownHasBoss && ownRanged === 0) {
    return pickFirstAvailable([1, 3, 0]);
  }

  // 4. Gate-Breach Opportunism: When enemy gate is down, sprint fast flag-runners!
  if (api.gates[enemySide].hp <= 0 && (ownFront >= 1 || ownUnits.length === 0)) {
    return pickFirstAvailable([3, 0, 1]);
  }

  // 5. Speed & ETA Synchronized Wave Staging (Warlord & Impossible Bots)
  if (strategicStaging) {
    return pickSynchronizedWaveUnit(api, side, profile, allowSavingForBoss);
  }

  if (profile && profile.stalemate && allowSavingForBoss && api.isTroopAvailable(side, 4)) {
    if (food < 38) return null;
    return 4;
  }

  // 6. Never deploy fragile ranged units without a frontline tank/vanguard
  if (ownFront === 0 && !canAfford(4)) {
    if (enemyHasRanged) return pickFirstAvailable([2, 3, 0]);
    return pickFirstAvailable([2, 0, 3]);
  }

  // 7. Adaptive Habit Counters
  if (habit === "turret_camper") return pickFirstAvailable([3, 0, 1, 4]);
  if (habit === "shield_wall") {
    if (allowSavingForBoss && api.isTroopAvailable(side, 4) && food >= 24 && food < 38 && ownRanged >= 1) return null;
    if (canAfford(4)) return 4;
    return pickFirstAvailable([3, 1, 0, 2]);
  }
  if (habit === "ranged_spam") return pickFirstAvailable([3, 2, 0, 4, 1]);
  if (habit === "boss_hoarder") {
    if (allowSavingForBoss && api.isTroopAvailable(side, 4) && food >= 22 && food < 38) return null;
    if (canAfford(4)) return 4;
    return pickFirstAvailable([1, 3, 0, 2]);
  }
  if (habit === "rush_spam") {
    if (ownFront <= ownRanged) return pickFirstAvailable([2, 0, 3, 1]);
    return pickFirstAvailable([1, 3, 0, 2]);
  }

  if (enemyHasBoss) {
    if (canAfford(4)) return 4;
    if (allowSavingForBoss && api.isTroopAvailable(side, 4) && food >= 25 && ownRanged >= 1) return null;
    return pickFirstAvailable([1, 3, 2, 0]);
  }
  if (enemyHasRanged) return pickFirstAvailable([3, 2, 0, 1]);
  if (enemyHasShield) return pickFirstAvailable([3, 1, 4, 0]);

  if (allowSavingForBoss && enemyUnits.length === 0 && food >= 28 && food < 38 && api.isTroopAvailable(side, 4)) {
    return null;
  }
  if (canAfford(4)) return 4;
  if (ownFront <= ownRanged) return pickFirstAvailable([2, 0, 3, 1]);
  return pickFirstAvailable([1, 3, 0, 2]);
}

// =========================================================================
// RUSH TACTICIAN HELPERS (Speed-Synced Blitz Waves)
// =========================================================================
function chooseRushCrossbowTarget(api, side, profile) {
  const enemySide = 1 - side;
  const enemyUnits = api.units.filter(u => u.side === enemySide && u.hp > 0);
  const ownFlag = api.flags[side];
  const habit = profile ? profile.dominant : "balanced";

  if (ownFlag.carrier && ownFlag.carrier.side === enemySide) {
    const c = ownFlag.carrier;
    return { x: c.x, y: c.y - 6, ammo: (c.type === 2 || c.type === 4) ? 2 : 0, unit: c };
  }

  if (enemyUnits.length > 0) {
    enemyUnits.sort((a, b) => (side === 0 ? a.x - b.x : b.x - a.x));
    const lead = enemyUnits[0];
    if (lead.type === 2 || lead.type === 4) {
      return { x: lead.x, y: lead.y - 7, ammo: 2, unit: lead };
    }
    if (enemyUnits.length >= 2) {
      const useAmmo = (habit === "shield_wall") ? 1 : (Math.random() < 0.72 ? 3 : 1);
      const cluster = findBestClusterTarget(api, side, enemyUnits, useAmmo);
      if (cluster.count >= 2) {
        return { x: cluster.x, y: cluster.y, ammo: useAmmo, unit: null };
      }
    }
    return { x: lead.x, y: lead.y - 7, ammo: 0, unit: lead };
  }

  const enemyGate = api.gates[enemySide];
  if (enemyGate.hp > 0) {
    return { x: enemyGate.x, y: api.GROUND_Y - 10, ammo: Math.random() < 0.65 ? 2 : 1, unit: null };
  }
  const frontRooms = api.castleSlots.filter(s => s.side === enemySide && s.alive);
  if (frontRooms.length > 0) {
    frontRooms.sort((a, b) => (side === 0 ? a.x - b.x : b.x - a.x));
    return { x: frontRooms[0].x, y: frontRooms[0].y - 7, ammo: 2, unit: null };
  }
  return { x: 200, y: api.GROUND_Y - 4, ammo: 1, unit: null };
}

function chooseRushTroop(api, side, profile) {
  const enemySide = 1 - side;
  const food = api.teams[side].food;
  const enemyUnits = api.units.filter(u => u.side === enemySide && u.hp > 0);
  const ownUnits = api.units.filter(u => u.side === side && u.hp > 0);
  const habit = profile ? profile.dominant : "balanced";
  const ownFlag = api.flags[side];
  const ownFlagStolenOrDropped = (ownFlag.carrier && ownFlag.carrier.side === enemySide) ||
    (ownFlag.carrier === null && Math.abs(ownFlag.x - ownFlag.homeX) > 4);

  const canAfford = t => api.isTroopAvailable(side, t) && food >= api.getUnitSpec(side, t).food;
  const pickFirstAvailable = list => list.find(t => canAfford(t));

  const enemyClose = enemyUnits.some(u => (side === 0 ? u.x < 190 : u.x > 210));
  const ownVanguard = ownUnits.filter(u => u.type === 0 || u.type === 2 || u.type === 4 || (u.type === 3 && !api.getUnitSpec(side, 3).rangedType)).length;
  const ownRanged   = ownUnits.filter(u => u.type === 1 || (u.type === 3 && api.getUnitSpec(side, 3).rangedType)).length;

  if (enemyClose || ownFlagStolenOrDropped) {
    return pickFirstAvailable([3, 0, 2, 1]);
  }
  if (api.gates[enemySide].hp <= 0) {
    return pickFirstAvailable([3, 0, 1]);
  }

  // Stage 28F so a vanguard + fast striker hit the gate together!
  if (profile && profile.mem) {
    const mem = profile.mem;
    if (ownUnits.length === 0 && enemyUnits.length === 0) {
      if (food < 28) {
        mem.stagingWave = true;
        return null;
      }
      mem.stagingWave = false;
    }
    if (mem.stagingWave && food < 28 && enemyUnits.length === 0) return null;
    mem.stagingWave = false;
  }

  if (ownVanguard === 0) return pickFirstAvailable([2, 3, 0, 4]);
  if (habit === "shield_wall") {
    if (canAfford(4)) return 4;
    return pickFirstAvailable([1, 3, 0]);
  }
  if (ownRanged < ownVanguard) return pickFirstAvailable([1, 3, 0, 4]);
  return pickFirstAvailable([3, 0, 2, 4]);
}

// =========================================================================
// REGISTERED AI DIFFICULTY TIERS
// =========================================================================

// 1. EASY: SQUIRE BOT
registerAI({
  id: "easy",
  name: "Squire Bot (Easy)",
  step(api, side = 1) {
    const profile = updateOpponentMemory(api, side);
    if (api.frameCount % 25 === (side * 11) && api.towers[side].cooldown === 0) {
      const tgt = chooseCrossbowTarget(api, side, false, profile, 0);
      aimAndFireBallistic(api, side, tgt.x, tgt.y, tgt.ammo, 0.22, tgt.unit);
    }
    if (api.frameCount % 120 === (side * 40) && api.teams[side].food >= 10) {
      const pick = chooseCounterTroop(api, side, false, profile, false);
      if (pick !== undefined && pick !== null) api.spawnUnit(side, pick);
    }
  }
});

// 2. NORMAL: COMMANDER BOT
registerAI({
  id: "balanced",
  name: "Commander Bot (Normal)",
  step(api, side = 1) {
    const profile = updateOpponentMemory(api, side);
    if (api.frameCount % 11 === (side * 5) && api.towers[side].cooldown === 0) {
      const tgt = chooseCrossbowTarget(api, side, true, profile, 0);
      aimAndFireBallistic(api, side, tgt.x, tgt.y, tgt.ammo, 0.055, tgt.unit);
    }

    if (api.frameCount % 44 === (side * 18)) {
      const pick = chooseCounterTroop(api, side, true, profile, false);
      if (pick !== undefined && pick !== null) api.spawnUnit(side, pick);
    }
  }
});

// 3. HARD: WARLORD BOT (ETA-Synchronized Waves + Smart Room Sniping)
registerAI({
  id: "hard",
  name: "Warlord Bot (Hard)",
  step(api, side = 1) {
    const profile = updateOpponentMemory(api, side);
    if (api.frameCount % 5 === (side * 2) && api.towers[side].cooldown === 0) {
      const tgt = chooseCrossbowTarget(api, side, true, profile, 0.25);
      aimAndFireBallistic(api, side, tgt.x, tgt.y, tgt.ammo, 0.01, tgt.unit);
    }

    if (api.frameCount % 22 === (side * 9)) {
      const pick = chooseCounterTroop(api, side, true, profile, true);
      if (pick !== undefined && pick !== null) api.spawnUnit(side, pick);
    }
  }
});

// 4. RUSH TACTICIAN (Adaptive Speed-Synced Blitz Waves)
registerAI({
  id: "rusher",
  name: "Rush Tactician",
  step(api, side = 1) {
    const profile = updateOpponentMemory(api, side);
    if (api.frameCount % 4 === (side * 2) && api.towers[side].cooldown === 0) {
      const tgt = chooseRushCrossbowTarget(api, side, profile);
      aimAndFireBallistic(api, side, tgt.x, tgt.y, tgt.ammo, 0.015, tgt.unit);
    }

    if (api.frameCount % 18 === (side * 8)) {
      const pick = chooseRushTroop(api, side, profile);
      if (pick !== undefined && pick !== null) api.spawnUnit(side, pick);
    }
  }
});

// 5. IMPOSSIBLE: GRANDMASTER BOT (Zero-Error Exact Kinematics, 100% Mid-Air Intercepts, ETA-Synced Combined Arms & Hero Coordination)
registerAI({
  id: "impossible",
  name: "Impossible Bot",
  step(api, side = 1) {
    const profile = updateOpponentMemory(api, side);
    if (api.frameCount % 1 === 0 && api.towers[side].cooldown === 0) {
      const tgt = chooseCrossbowTarget(api, side, true, profile, 1.0);
      aimAndFireBallistic(api, side, tgt.x, tgt.y, tgt.ammo, 0, tgt.unit);
    }

    if (api.frameCount % 10 === (side * 5)) {
      const pick = chooseCounterTroop(api, side, true, profile, true);
      if (pick !== undefined && pick !== null) api.spawnUnit(side, pick);
    }
  }
});
// =========================================================================
// AI HERO SUMMON TIMING & TACTICAL CONTROL (Flag-Free Bodyguard & Assassin)
// =========================================================================
function getAiHeroControl(api, side, hero, spec) {
  const enemySide = 1 - side;
  const enemyUnits = api.units.filter(u => u.side === enemySide && u.hp > 0);
  const ownUnits = api.units.filter(u => u.side === side && u.hp > 0);
  const enemyHero = (window.HeroSystem && window.HeroSystem.isHeroActive(enemySide))
    ? window.HeroSystem.state[enemySide].hero
    : null;
  const st = window.HeroSystem.state[side];

  let targetX = api.gates[enemySide].hp > 0 ? api.gates[enemySide].x : (side === 0 ? api.W - 65 : 65);
  let hasCombatTarget = api.gates[enemySide].hp > 0;
  let bestPriority = -1;

  // 1. Highest priority: Slay enemy thief carrying our flag (Hero never touches the flag itself!)
  const ownFlag = api.flags[side];
  if (ownFlag.carrier && ownFlag.carrier.side === enemySide) {
    targetX = ownFlag.carrier.x;
    hasCombatTarget = true;
    bestPriority = 120;
  }

  // 2. Bodyguard our own soldier who is carrying/recovering a flag by intercepting nearby enemies
  const ourFlagRunner = ownUnits.find(u => u.carryingFlag || u.recoveringOwnFlag);
  if (ourFlagRunner && bestPriority < 100) {
    const chasers = enemyUnits.filter(e => Math.abs(e.x - ourFlagRunner.x) < 95);
    if (chasers.length > 0) {
      chasers.sort((a, b) => Math.abs(a.x - ourFlagRunner.x) - Math.abs(b.x - ourFlagRunner.x));
      targetX = chasers[0].x;
      hasCombatTarget = true;
      bestPriority = 105;
    } else {
      // Patrol forward toward the enemy side ahead of the runner (do NOT swing at the runner!)
      const forwardDir = side === 0 ? 1 : -1;
      targetX = Math.max(85, Math.min(api.W - 85, ourFlagRunner.x + forwardDir * 32));
      hasCombatTarget = false;
      bestPriority = 85;
    }
  }

  // 3. Duel enemy Hero if active
  if (enemyHero && bestPriority < 95) {
    targetX = enemyHero.x;
    hasCombatTarget = true;
    bestPriority = 95;
  }

  // 4. Assassinate fragile backline archers/casters or closest threat
  for (const u of enemyUnits) {
    const d = Math.abs(u.x - hero.x);
    const isBackliner = u.type === 1 || u.type === 3;
    const score = (isBackliner ? 72 : 45) - d * 0.14;
    if (score > bestPriority) {
      bestPriority = score;
      targetX = u.x;
      hasCombatTarget = true;
    }
  }

  // 5. Tactical retreat toward friendly lines if low on energy and outnumbered
  const lowEnergy = st.energy < st.maxEnergy * 0.24;
  const outnumbered = enemyUnits.length >= ownUnits.length + 2;
  if (lowEnergy && outnumbered && bestPriority < 100) {
    targetX = side === 0 ? 92 : api.W - 92;
    hasCombatTarget = false;
  }

  const diff = targetX - hero.x;
  const dirToTarget = diff >= 0 ? 1 : -1;
  let moveDir = 0;
  let wantJump = false;
  let wantAttack = false;

  // Jump over frontline tanks/shields to strike fragile backliners or dodge incoming projectiles!
  const blockerInWay = enemyUnits.some(u =>
    (u.type === 2 || u.type === 4) &&
    Math.abs(u.x - hero.x) < 22 &&
    Math.sign(u.x - hero.x) === dirToTarget &&
    Math.abs(targetX - hero.x) > 26
  );
  const incomingProjectile = api.projectiles.some(p =>
    p.side === enemySide &&
    Math.abs(p.x - hero.x) < 28 &&
    Math.abs(p.y - (hero.y - 8)) < 14 &&
    (side === 0 ? p.vx < 0 : p.vx > 0)
  );

  if (hero.onGround && (blockerInWay || incomingProjectile)) {
    wantJump = true;
  }

  // Only attack when an actual enemy unit, enemy hero, or enemy gate is within striking range!
  const enemyInRange =
    enemyUnits.some(u => Math.abs(u.x - hero.x) <= spec.range + 2) ||
    (enemyHero && Math.abs(enemyHero.x - hero.x) <= spec.range + 2) ||
    (api.gates[enemySide].hp > 0 && Math.abs(api.gates[enemySide].x - hero.x) <= spec.range + 2);

  if (Math.abs(diff) > spec.range - 3) {
    moveDir = dirToTarget;
  } else if (hasCombatTarget && enemyInRange) {
    hero.facing = dirToTarget;
    wantAttack = true;
  } else {
    // Face toward the enemy castle while guarding!
    hero.facing = side === 0 ? 1 : -1;
  }

  return { moveDir, wantJump, wantAttack };
}