function fireCrossbow(side) {
  if (gameOver || buildMode || onStartScreen) return;
  const t = towers[side];
  if (t.cooldown > 0) return;

  const ammoIdx = t.ammo;
  const ammoCfg = getClanAmmoList(side)[ammoIdx];
  const isBoulder = ammoCfg.style === "boulder" || ammoCfg.style === "fire_boulder";
  t.maxCooldown = ammoCfg.cd;
  t.cooldown = ammoCfg.cd;
  SFX.shoot(isBoulder ? 2 : 0);

  const atkMult = (
    side === 0 &&
    window._activeCampaignBattle &&
    window.CampaignUpgrades &&
    typeof window.CampaignUpgrades.getMultipliers === "function"
  )
    ? (window.CampaignUpgrades.getMultipliers("hero").dmgMult || 1)
    : 1;
  const shotDmg = Math.round(ammoCfg.dmg * atkMult);

  const speed = t.power * ammoCfg.speedMult;
  const muzzleX = t.x + Math.cos(t.angle) * 7;
  const muzzleY = t.y - 2 + Math.sin(t.angle) * 7;

  if (ammoCfg.count > 1) {
    const spreads = [-0.16, -0.05, 0.05, 0.16];
    const mults = [0.92, 1.03, 0.98, 0.94];
    for (let s = 0; s < ammoCfg.count; s++) {
      projectiles.push({
        side,
        ammo: ammoIdx,
        ammoCfg,
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(t.angle + spreads[s % 4]) * speed * mults[s % 4],
        vy: Math.sin(t.angle + spreads[s % 4]) * speed * mults[s % 4],
        dmg: shotDmg,
        radius: isBoulder ? 1 : 0,
        grace: 6
      });
    }
  } else {
    projectiles.push({
      side,
      ammo: ammoIdx,
      ammoCfg,
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(t.angle) * speed,
      vy: Math.sin(t.angle) * speed,
      dmg: shotDmg,
      radius: isBoulder ? 1 : 0,
      grace: 6
    });
  }
}

function checkSolidHitAt(gx, gy, radius, side, grace) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = gx + dx;
      const cy = gy + dy;
      if (!inBounds(cx, cy)) continue;
      const cell = grid[idx(cx, cy)];
      if (cell === RUBBLE) {
        setCell(cx, cy, EMPTY);
        continue;
      }
      if (isSolidTerrain(cell)) {
        const isOwnCastle = (side === 0 && isBlueBlock(cell)) || (side === 1 && isRedBlock(cell));
        if (isOwnCastle && grace > 0) continue;
        return { hit: true, x: cx, y: cy, cell };
      }
    }
  }
  return { hit: false };
}

function stepProjectiles() {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (p.grace > 0) p.grace--;

    const ammoCfg = p.ammoCfg || DEFAULT_AMMO[p.ammo || 0];
    const isBoulder = ammoCfg.style === "boulder" || ammoCfg.style === "fire_boulder";
    const isFire = ammoCfg.fire || ammoCfg.style === "fire" || ammoCfg.style === "fire_boulder";

    const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy) * 1.5));
    const stepVx = p.vx / steps;
    const stepVy = p.vy / steps;
    let removed = false;

    for (let s = 0; s < steps; s++) {
      p.x += stepVx;
      p.y += stepVy;

      const gx = Math.round(p.x);
      const gy = Math.round(p.y);
      if (gx < 0 || gx >= W || gy >= H) {
        projectiles.splice(i, 1);
        removed = true;
        break;
      }
      if (gy < 0) continue;

      if (!p.fromUnit) {
        for (let j = i - 1; j >= 0; j--) {
          const other = projectiles[j];
          if (!other.fromUnit && other.side !== p.side && Math.hypot(p.x - other.x, p.y - other.y) < 3.5) {
            addPuff(p.x, p.y, "#facc15");
            if (p.side >= 0) teams[p.side].gold += 8;
            SFX.chime();
            projectiles.splice(i, 1);
            projectiles.splice(j, 1);
            i--;
            removed = true;
            break;
          }
        }
        if (removed) break;
      }

      for (let uIdx = units.length - 1; uIdx >= 0; uIdx--) {
        const u = units[uIdx];
        if (u.side === p.side) continue;
        const hitTop = u.type === 4 ? u.y - 21 : u.y - 14;
        const hitHalfW = u.type === 4 ? 6.5 : 4.8;
        if (Math.abs(p.x - u.x) < hitHalfW && p.y >= hitTop && p.y <= u.y + 1) {
          const blockedByShield = u.type === 2 && !isBoulder && ((u.side === 0 && p.vx < 0) || (u.side === 1 && p.vx > 0));
          if (blockedByShield) {
            addPuff(p.x, p.y, "#94a3b8");
            SFX.impact(false);
          } else {
            u.hp -= p.dmg;
            if (p.burnDuration) u.burnTimer = Math.max(u.burnTimer || 0, p.burnDuration);
            u.hitFlash = 4;
            addPuff(u.x, u.y - 8, isFire ? "#f97316" : "#e2e8f0");
            SFX.impact(isBoulder);
            if (u.hp <= 0) {
              dropFlagIfCarrying(u);
              addPuff(u.x, u.y - 8, "#cbd5e1");
              units.splice(uIdx, 1);
              if (p.side >= 0) teams[p.side].gold += u.type === 4 ? 22 : 6;
              syncUnitButtons();
            }
          }
          projectiles.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) break;

      for (const slot of castleSlots) {
        if (!slot.alive || slot.side === p.side) continue;
        if (Math.abs(p.x - slot.x) < 6 && p.y >= slot.y - 15 && p.y <= slot.y + 1) {
          const directDmg = isBoulder ? 29 : isFire ? 24 : 14;
          damageRoomSlot(slot, directDmg);
          SFX.impact(isBoulder);
          projectiles.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) break;

      if (p.side >= 0) {
        const enemySide = 1 - p.side;
        const enemyGate = gates[enemySide];
        if (enemyGate.hp > 0 && Math.abs(gx - enemyGate.x) <= 2 + p.radius && gy >= GROUND_Y - 18 && gy <= GROUND_Y) {
          damageGate(enemySide, isBoulder ? 34 : isFire ? 24 : (p.fromUnit ? p.dmg : 10));
          projectiles.splice(i, 1);
          removed = true;
          break;
        }
      }

      const hitInfo = checkSolidHitAt(gx, gy, p.radius, p.side, p.grace);
      if (hitInfo.hit) {
        const isEnemyBlock = (p.side !== 1 && isRedBlock(hitInfo.cell)) || (p.side !== 0 && isBlueBlock(hitInfo.cell));
        const isMapObstacle = hitInfo.cell === MAP_STONE;
        if (isEnemyBlock || isMapObstacle) {
          PhysicsEngine.applyBlast(getSharedApi(), hitInfo.x, hitInfo.y, ammoCfg, Math.max(0, p.side));
          addPuff(hitInfo.x, hitInfo.y, isFire ? "#f97316" : isBoulder ? "#facc15" : "#94a3b8");
          if (isBoulder && isEnemyBlock && p.side >= 0) teams[p.side].gold += 3;
        } else if (!p.fromUnit || p.side === -1) {
          if (isFire) PhysicsEngine.applyBlast(getSharedApi(), hitInfo.x, hitInfo.y, ammoCfg, Math.max(0, p.side));
          SFX.impact(isBoulder);
          addPuff(hitInfo.x, hitInfo.y, isFire ? "#f97316" : "#94a3b8");
        }
        projectiles.splice(i, 1);
        removed = true;
        break;
      }
    }

    if (removed) continue;

    p.vy += p.fromUnit ? 0.085 : (isBoulder ? 0.16 : 0.11);

    if (isFire && Math.random() < 0.65) {
      addPuff(p.x, p.y, Math.random() < 0.5 ? "#f97316" : "#facc15");
    }
  }
}