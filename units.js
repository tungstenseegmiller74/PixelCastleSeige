function spawnUnit(side, typeIdx) {
  if (gameOver || buildMode || onStartScreen) return;
  if (!isTroopAvailable(side, typeIdx)) return;

  const spec = getUnitSpec(side, typeIdx);
  if (teams[side].food < spec.food) return;

  teams[side].food -= spec.food;
  SFX.chime();

  const spawnX = side === 0 ? 80 : W - 80;
  const roles = ["knight", "archer", "shield", "ram", "golem"];
  const unitObj = {
    side,
    type: typeIdx,
    role: roles[typeIdx] || "knight",
    x: spawnX,
    y: getGroundSurfaceY(spawnX),
    hp: spec.hp,
    maxHp: spec.hp,
    dmg: spec.dmg,
    vx: spec.speed,
    cd: 0,
    swingTimer: 0,
    swingMax: 10,
    hitFlash: 0,
    anim: 0,
    carryingFlag: false,
    recoveringOwnFlag: false,
    returningHome: false
  };

  if (side === 0 && window._activeCampaignBattle && window.CampaignUpgrades) {
    const mults = typeof window.CampaignUpgrades.getMultipliers === "function"
      ? window.CampaignUpgrades.getMultipliers(unitObj.role)
      : { hpMult: 1, dmgMult: 1, spdMult: 1 };
    unitObj._dmgMult = mults.dmgMult || 1;
    unitObj._spdMult = mults.spdMult || 1;
    if (typeof window.CampaignUpgrades.applyToUnit === "function") {
      window.CampaignUpgrades.applyToUnit(unitObj);
    }
  }

  units.push(unitObj);
  syncUnitButtons();
}

function damageGate(side, amount) {
  const g = gates[side];
  if (g.hp <= 0) return;
  g.hp = Math.max(0, g.hp - amount);
  g.hitFlash = 7;
  SFX.impact(amount >= 25);
  addPuff(g.x, GROUND_Y - 9, "#d97706");

  if (g.hp <= 0) {
    SFX.impact(true);
    for (let p = 0; p < 10; p++) {
      addPuff(g.x + (Math.random() * 6 - 3), GROUND_Y - 4 - Math.random() * 14, "#b45309");
    }
  }
}

function damageRoomSlot(slot, dmg) {
  if (!slot.alive) return;
  slot.hp -= dmg;
  const puffColor = slot.kind === "gold" ? "#facc15" : slot.kind === "food" ? "#fb923c" : slot.kind === "men" ? "#c084fc" : "#facc15";
  addPuff(slot.x, slot.y - 7, puffColor);
  if (slot.hp <= 0) {
    slot.hp = 0;
    slot.alive = false;
    addPuff(slot.x, slot.y - 7, "#f87171");
    SFX.impact(true);
    recountCastleStats(false);
    syncUnitButtons();
  }
}

function dropFlagIfCarrying(u) {
  if (u.carryingFlag) {
    const enemySide = 1 - u.side;
    flags[enemySide].carrier = null;
    flags[enemySide].x = u.x;
    flags[enemySide].y = getGroundSurfaceY(u.x) - 11;
    u.carryingFlag = false;
  }
  if (u.recoveringOwnFlag) {
    const ownFlag = flags[u.side];
    ownFlag.carrier = null;
    ownFlag.x = u.x;
    ownFlag.y = getGroundSurfaceY(u.x) - 11;
    u.recoveringOwnFlag = false;
  }
}

function stepUnits() {
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.hp <= 0) continue;

    const clan = getClan(sideClans[u.side]);
    if (typeof clan.onUnitStep === "function") clan.onUnitStep(getSharedApi(), u);

    const spec = getUnitSpec(u.side, u.type);
    const useCampaignMults = u.side === 0 && Boolean(window._activeCampaignBattle);
    const dmgFactor = useCampaignMults ? (u._dmgMult || 1) : 1;
    const spdFactor = useCampaignMults ? (u._spdMult || 1) : 1;
    const effectiveDmg = Math.round(spec.dmg * dmgFactor);
    const effectiveGateDmg = Math.round(spec.gateDmg * dmgFactor);
    const effectiveSpeed = spec.speed * spdFactor;

    if (u.cd > 0) u.cd--;
    if (u.swingTimer > 0) u.swingTimer--;
    u.anim += u.type === 4 ? 0.14 : (effectiveSpeed > 0.6 ? 0.30 : 0.20);
    u.y = getGroundSurfaceY(u.x);

    const isHeadingHome = u.carryingFlag || u.recoveringOwnFlag || u.returningHome;
    const dir = isHeadingHome ? (u.side === 0 ? -1 : 1) : (u.side === 0 ? 1 : -1);

    const ownFlag = flags[u.side];
    if (
      !u.carryingFlag &&
      !u.recoveringOwnFlag &&
      ownFlag.carrier === null &&
      ownFlag.x >= 0 &&
      Math.abs(ownFlag.x - ownFlag.homeX) > 4 &&
      Math.abs(u.x - ownFlag.x) < 7
    ) {
      u.recoveringOwnFlag = true;
      u.returningHome = true;
      ownFlag.carrier = u;
      addPuff(u.x, u.y - 8, getTeamColors(u.side).glow);
      SFX.chime();
    }

    let targetEnemy = null;
    let bestDist = spec.range + 1;
    for (const other of units) {
      if (other.side === u.side || other.hp <= 0) continue;
      const d = Math.abs(other.x - u.x);
      if (d <= spec.range && d < bestDist) {
        bestDist = d;
        targetEnemy = other;
      }
    }

    if (targetEnemy && !isHeadingHome) {
      if (u.cd === 0) {
        u.cd = spec.cd;
        u.swingMax = u.type === 4 ? 18 : 12;
        u.swingTimer = u.swingMax;

        const isRangedShooter = u.type === 1 || (u.type === 3 && spec.rangedType);
        if (isRangedShooter) {
          if (spec.rangedType === "hwacha_volley") {
            u.hwachaQueue = 10;
            u.hwachaTick = 0;
            u.hwachaTargetX = targetEnemy.x;
          } else {
            SFX.shoot(0);
            const isFireShot = spec.rangedType === "fire_arrow";
            const startX = u.x + dir * 4;
            const startY = u.y - 11;
            const dist = Math.abs(targetEnemy.x - startX);
            const flightFrames = Math.max(8, Math.min(36, Math.round(dist / 5.5)));
            const enemyDir = (targetEnemy.carryingFlag || targetEnemy.recoveringOwnFlag || targetEnemy.returningHome)
              ? (targetEnemy.side === 0 ? -1 : 1)
              : (targetEnemy.side === 0 ? 1 : -1);
            const enemyVelX = enemyDir * getUnitSpec(targetEnemy.side, targetEnemy.type).speed * 0.45;
            const predictedX = targetEnemy.x + enemyVelX * flightFrames;
            const dx = predictedX - startX;
            const dy = (targetEnemy.y - 7) - startY;
            const gravity = 0.085;
            const vx = dx / flightFrames;
            const vy = (dy / flightFrames) - 0.5 * gravity * flightFrames;

            projectiles.push({
              side: u.side,
              ammo: 0,
              ammoCfg: { style: isFireShot ? "fire" : (spec.rangedType || "arrow"), fire: isFireShot, blastR: 2 },
              fromUnit: true,
              burnDuration: isFireShot ? 90 : 0,
              rangedStyle: isFireShot ? "fire" : (spec.rangedType || "arrow"),
              x: startX,
              y: startY,
              vx,
              vy,
              dmg: effectiveDmg,
              radius: 0,
              grace: 6
            });
          }
        } else if (u.type === 2) {
          SFX.impact(false);
          targetEnemy.hp -= effectiveDmg;
          targetEnemy.hitFlash = 4;
          const knockback = (targetEnemy.type === 3 || targetEnemy.type === 4) ? 2 : 8;
          targetEnemy.x = Math.max(14, Math.min(W - 14, targetEnemy.x + dir * knockback));
          addPuff(targetEnemy.x, targetEnemy.y - 6, getTeamColors(u.side).glow);
          if (targetEnemy.hp <= 0) teams[u.side].gold += 6;
        } else if (u.type === 4) {
          SFX.impact(true);
          const smashX = u.x + dir * 12;
          const tc = getTeamColors(u.side);
          addPuff(smashX, u.y - 1, "#94a3b8");
          addPuff(smashX + dir * 4, u.y - 3, "#cbd5e1");
          addPuff(smashX, u.y - 5, tc.glow);
          for (const other of units) {
            if (other.side === u.side || other.hp <= 0) continue;
            if (Math.abs(other.x - smashX) <= 16) {
              other.hp -= effectiveDmg;
              other.hitFlash = 4;
              if (other.type !== 4) other.x = Math.max(14, Math.min(W - 14, other.x + dir * 8));
              addPuff(other.x, other.y - 6, "#cbd5e1");
              if (other.hp <= 0) teams[u.side].gold += 8;
            }
          }
        } else {
          targetEnemy.hp -= effectiveDmg;
          targetEnemy.hitFlash = 4;
          addPuff(targetEnemy.x, targetEnemy.y - 6, "#facc15");
          if (targetEnemy.hp <= 0) teams[u.side].gold += 6;
        }

        if (typeof clan.onUnitAttack === "function") clan.onUnitAttack(getSharedApi(), u, targetEnemy);
      }
      continue;
    }

    const enemySide = 1 - u.side;
    const enemyGate = gates[enemySide];
    let blockedByDoor = false;
    const isRangedUnit = u.type === 1 || (u.type === 3 && spec.rangedType);
    if (!isHeadingHome && enemyGate.hp > 0) {
      const distToDoor = Math.abs(u.x - enemyGate.x);
      const stopDist = isRangedUnit ? spec.range : (u.type === 4 ? 10 : 7);
      if (distToDoor <= stopDist) {
        blockedByDoor = true;
        if (u.cd === 0) {
          u.cd = spec.cd;
          u.swingMax = u.type === 4 ? 18 : 10;
          u.swingTimer = u.swingMax;

          if (spec.rangedType === "hwacha_volley") {
            u.hwachaQueue = 10;
            u.hwachaTick = 0;
            u.hwachaTargetX = enemyGate.x;
          } else if (isRangedUnit) {
            SFX.shoot(0);
            const isFireShot = spec.rangedType === "fire_arrow";
            const startX = u.x + dir * 4;
            const startY = u.y - 11;
            const flightFrames = Math.max(8, Math.min(36, Math.round(distToDoor / 5.5)));
            const dx = enemyGate.x - startX;
            const dy = (GROUND_Y - 9) - startY;
            const gravity = 0.085;
            projectiles.push({
              side: u.side,
              ammo: 0,
              ammoCfg: { style: isFireShot ? "fire" : (spec.rangedType || "arrow"), fire: isFireShot, blastR: 2 },
              fromUnit: true,
              rangedStyle: isFireShot ? "fire" : (spec.rangedType || "arrow"),
              x: startX,
              y: startY,
              vx: dx / flightFrames,
              vy: (dy / flightFrames) - 0.5 * gravity * flightFrames,
              dmg: effectiveGateDmg,
              radius: 0,
              grace: 6
            });
          } else {
            damageGate(enemySide, effectiveGateDmg);
          }
        }
      }
    }

    if (!blockedByDoor) {
      u.x += dir * effectiveSpeed;
      u.x = Math.max(12, Math.min(W - 12, u.x));
      u.y = getGroundSurfaceY(u.x);
    }

    const enemyFlag = flags[enemySide];
    if (!u.carryingFlag && !u.recoveringOwnFlag && enemyFlag.carrier === null && enemyFlag.x >= 0 && Math.abs(u.x - enemyFlag.x) < 6) {
      u.carryingFlag = true;
      u.returningHome = true;
      enemyFlag.carrier = u;
      SFX.chime();
    }

    const farEndX = u.side === 0 ? W - 54 : 54;
    if (!u.carryingFlag && !u.recoveringOwnFlag && !u.returningHome) {
      if ((u.side === 0 && u.x >= farEndX) || (u.side === 1 && u.x <= farEndX)) {
        u.returningHome = true;
        addPuff(u.x, u.y - 6, getTeamColors(u.side).glow);
      }
    }

    const homeGateX = u.side === 0 ? 78 : W - 78;
    if (u.carryingFlag) {
      enemyFlag.x = u.x;
      enemyFlag.y = u.y - (u.type === 4 ? 22 : 16);
      if ((u.side === 0 && u.x <= homeGateX) || (u.side === 1 && u.x >= homeGateX)) {
        endMatch(u.side, "Captured the Enemy Royal Flag!");
        return;
      }
    } else if (u.recoveringOwnFlag) {
      ownFlag.x = u.x;
      ownFlag.y = u.y - (u.type === 4 ? 22 : 16);
      if ((u.side === 0 && Math.abs(u.x - ownFlag.homeX) <= 6) || (u.side === 1 && Math.abs(u.x - ownFlag.homeX) <= 6)) {
        ownFlag.x = ownFlag.homeX;
        ownFlag.y = ownFlag.homeY;
        ownFlag.carrier = null;
        u.recoveringOwnFlag = false;
        u.returningHome = false;
        addPuff(ownFlag.homeX, ownFlag.homeY, getTeamColors(u.side).glow);
        SFX.chime();
      }
    } else if (u.returningHome) {
      if ((u.side === 0 && u.x <= homeGateX) || (u.side === 1 && u.x >= homeGateX)) {
        u.returningHome = false;
        u.hp = Math.min(u.maxHp, u.hp + 20);
        addPuff(u.x, u.y - 6, "#4ade80");
        SFX.chime();
      }
    }
  }

  let anyDied = false;
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i];
    if (u.hp <= 0) {
      dropFlagIfCarrying(u);
      addPuff(u.x, u.y - 6, "#cbd5e1");
      units.splice(i, 1);
      anyDied = true;
    }
  }
  if (anyDied) syncUnitButtons();
}