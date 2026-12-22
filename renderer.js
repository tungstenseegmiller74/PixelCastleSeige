window.GameRenderer = {
  drawBendingGate(ctx, g) {
    if (!g || g.hp <= 0) return;
    if (g.hitFlash > 0) g.hitFlash--;

    const baseY = g.y || GROUND_Y;
    const tc = g.side >= 0 ? getTeamColors(g.side) : { glow: "#facc15" };
    const damageRatio = 1 - g.hp / g.maxHp;
    const inwardDir = g.side === 0 ? -1 : (g.side === 1 ? 1 : (g.x < W / 2 ? 1 : -1));
    const maxBend = Math.round(damageRatio * 4) + (g.hitFlash > 0 ? 1 : 0);

    for (let dy = -1; dy < 18; dy++) {
      const arch = Math.sin(((dy + 1) / 19) * Math.PI);
      const bendX = Math.round(inwardDir * maxBend * arch);
      const px = g.x + bendX;
      const py = baseY - 18 + dy;

      ctx.fillStyle = g.hitFlash > 0 ? "#fef08a" : (dy % 2 === 0 ? "#78350f" : "#92400e");
      ctx.fillRect(px - 1, py, 3, 1);

      if (dy === 3 || dy === 9 || dy === 15) {
        ctx.fillStyle = "#334155";
        ctx.fillRect(px - 1, py, 3, 1);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(px, py, 1, 1);
      } else if (dy >= 6 && dy <= 12) {
        ctx.fillStyle = tc.glow;
        ctx.fillRect(px, py, 1, 1);
      }
    }

    if (g.hp < g.maxHp) {
      ctx.fillStyle = "#090d16";
      ctx.fillRect(g.x - 6, baseY - 22, 12, 3);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(g.x - 5, baseY - 21, Math.max(1, Math.round((g.hp / g.maxHp) * 10)), 1);
    }
  },

  drawSecretTowerRooms(ctx) {
    function drawExposed(x, y, color) {
      if (inBounds(x, y) && grid[y * W + x] === EMPTY) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    function fillExposed(x1, y1, w, h, color) {
      for (let y = y1; y < y1 + h; y++) {
        for (let x = x1; x < x1 + w; x++) {
          drawExposed(x, y, color);
        }
      }
    }

    for (let side = 0; side < 2; side++) {
      if (window.FieldClash && window.FieldClash.active) continue;
      if (window.WaveDirector && window.WaveDirector.active && side === 1) continue;

      const keepLeft = side === 0 ? 3 : W - 57;
      const p0 = keepLeft;
      const p1 = keepLeft + 17;
      const p2 = keepLeft + 34;

      // Secret Room 1: Wizard Chamber
      const wizRoomX = side === 0 ? p0 + 4 : p2 + 4;
      const wizRoomY = GROUND_Y - 82;

      fillExposed(wizRoomX, wizRoomY, 12, 13, "#45271a");
      fillExposed(wizRoomX, wizRoomY, 12, 1, "#29150d");
      fillExposed(wizRoomX, wizRoomY + 12, 12, 1, "#29150d");
      fillExposed(wizRoomX, wizRoomY, 1, 13, "#29150d");
      fillExposed(wizRoomX + 11, wizRoomY, 1, 13, "#29150d");

      drawExposed(wizRoomX + 2, wizRoomY + 10, "#38bdf8");
      drawExposed(wizRoomX + 2, wizRoomY + 11, "#0284c7");

      const wx = wizRoomX + 6;
      const wy = wizRoomY + 11;
      fillExposed(wx - 2, wy - 4, 4, 5, "#6d28d9");
      fillExposed(wx - 1, wy - 4, 2, 5, "#8b5cf6");
      fillExposed(wx - 1, wy - 7, 2, 2, "#fde68a");
      fillExposed(wx - 1, wy - 5, 2, 3, "#f8fafc");
      fillExposed(wx - 2, wy - 8, 4, 1, "#5b21b6");
      fillExposed(wx - 1, wy - 8, 2, 1, "#facc15");
      fillExposed(wx - 1, wy - 10, 2, 2, "#7c3aed");
      drawExposed(wx, wy - 11, "#8b5cf6");
      const staffX = side === 0 ? wx + 3 : wx - 3;
      fillExposed(staffX, wy - 7, 1, 8, "#92400e");
      drawExposed(staffX, wy - 8, "#38bdf8");
      drawExposed(staffX, wy - 9, "#e0f2fe");

      // Secret Room 2: Rubber Ducky Chamber
      const duckRoomX = side === 0 ? p1 + 5 : p1 + 4;
      const duckRoomY = GROUND_Y - 75;

      fillExposed(duckRoomX, duckRoomY, 10, 12, "#45271a");
      fillExposed(duckRoomX, duckRoomY, 10, 1, "#29150d");
      fillExposed(duckRoomX, duckRoomY + 11, 10, 1, "#29150d");
      fillExposed(duckRoomX, duckRoomY, 1, 12, "#29150d");
      fillExposed(duckRoomX + 9, duckRoomY, 1, 12, "#29150d");

      const dx = duckRoomX + 5;
      const dy = duckRoomY + 10;
      const faceDir = side === 0 ? 1 : -1;

      fillExposed(dx - 3, dy - 3, 6, 4, "#facc15");
      fillExposed(dx - 2, dy - 4, 4, 1, "#fef08a");
      drawExposed(dx - faceDir * 3, dy - 4, "#facc15");
      fillExposed(dx - 1, dy - 2, 2, 2, "#eab308");
      fillExposed(dx + faceDir * 1 - 1, dy - 7, 3, 3, "#facc15");
      fillExposed(dx + faceDir * 1 - 1, dy - 8, 2, 1, "#fef08a");
      drawExposed(dx + faceDir * 1, dy - 7, "#0f172a");
      fillExposed(dx + faceDir * 2, dy - 6, 2, 1, "#f97316");
    }
  },

  drawCrossbowTower(ctx, t) {
    if (!t || t.y < 0) return;
    if (t.cooldown > 0) t.cooldown--;
    const tx = Math.round(t.x);
    const ty = Math.round(t.y);
    const cos = Math.cos(t.angle);
    const sin = Math.sin(t.angle);
    const perp = t.angle + Math.PI / 2;
    const pCos = Math.cos(perp);
    const pSin = Math.sin(perp);
    const tc = getTeamColors(t.side);
    const ammoCfg = getClanAmmoList(t.side)[t.ammo];
    const isBoulder = ammoCfg.style === "boulder" || ammoCfg.style === "fire_boulder";

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(tx - 4, ty + 1, 9, 3);
    ctx.fillStyle = tc.main;
    ctx.fillRect(tx - 3, ty + 2, 7, 1);
    ctx.fillStyle = tc.glow;
    ctx.fillRect(tx - 1, ty + 2, 3, 1);

    ctx.fillStyle = "#475569";
    ctx.fillRect(tx - 3, ty - 2, 6, 3);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(tx - 1, ty - 2, 2, 2);

    const recoil = t.cooldown > t.maxCooldown - 4 ? -1.5 : 0;
    const bx = tx + cos * recoil;
    const by = ty - 2 + sin * recoil;

    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - cos * 5, by - sin * 5);
    ctx.lineTo(bx + cos * 7, by + sin * 7);
    ctx.stroke();

    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx - cos * 4, by - sin * 4);
    ctx.lineTo(bx + cos * 6, by + sin * 6);
    ctx.stroke();

    const tip1X = bx + cos * 3 + pCos * 6;
    const tip1Y = by + sin * 3 + pSin * 6;
    const tip2X = bx + cos * 3 - pCos * 6;
    const tip2Y = by + sin * 3 - pSin * 6;
    const frontX = bx + cos * 7;
    const frontY = by + sin * 7;

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip1X, tip1Y);
    ctx.quadraticCurveTo(frontX, frontY, tip2X, tip2Y);
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.fillRect(Math.round(tip1X), Math.round(tip1Y), 1, 1);
    ctx.fillRect(Math.round(tip2X), Math.round(tip2Y), 1, 1);

    const nockX = t.cooldown === 0 ? bx - cos * 3 : bx + cos * 5;
    const nockY = t.cooldown === 0 ? by - sin * 3 : by + sin * 5;
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tip1X, tip1Y);
    ctx.lineTo(nockX, nockY);
    ctx.lineTo(tip2X, tip2Y);
    ctx.stroke();

    if (t.cooldown === 0) {
      const fx = Math.round(frontX);
      const fy = Math.round(frontY);
      if (ammoCfg.style === "fire_boulder") {
        ctx.fillStyle = "#ea580c";
        ctx.fillRect(fx - 2, fy - 2, 4, 4);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      } else if (ammoCfg.style === "boulder") {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(fx - 2, fy - 2, 4, 4);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      } else if (ammoCfg.fire || ammoCfg.style === "fire") {
        ctx.fillStyle = "#f97316";
        ctx.fillRect(fx - 1, fy - 1, 3, 3);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(fx, fy, 1, 1);
      } else {
        ctx.fillStyle = tc.glow;
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(fx, fy, 1, 1);
      }
    } else {
      const pct = 1 - t.cooldown / t.maxCooldown;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty - 2, 7.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = tc.glow;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, ty - 2, 7.5, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }
    // Smoothly interpolated ballistic trajectory arc (zero jump-and-freeze stutter)
    const isActivelyAiming = window.aimGuideState && window.aimGuideState.active && window.aimGuideState.side === t.side;
    const speed = t.power * ammoCfg.speedMult;
    let px = t.x + cos * 7;
    let py = ty - 2 + sin * 7;
    let pvx = cos * speed;
    let pvy = sin * speed;
    let impactX = -1;
    let impactY = -1;
    let grace = 6;
    const arcPts = [{ x: px, y: py, dist: 0 }];
    let totalDist = 0;

    for (let frame = 0; frame < 110; frame++) {
      if (grace > 0) grace--;
      const subSteps = Math.max(1, Math.ceil(Math.hypot(pvx, pvy) * 1.5));
      const svx = pvx / subSteps;
      const svy = pvy / subSteps;
      let hit = false;

      for (let s = 0; s < subSteps; s++) {
        const prevX = px;
        const prevY = py;
        px += svx;
        py += svy;
        totalDist += Math.hypot(px - prevX, py - prevY);

        const gx = Math.round(px);
        const gy = Math.round(py);
        if (gx < 0 || gx >= W || gy >= H) { hit = true; break; }
        if (gy < 0) continue;

        // 1. Stop at enemy ground soldiers
        for (let uIdx = 0; uIdx < units.length; uIdx++) {
          const u = units[uIdx];
          if (u.side === t.side || u.hp <= 0) continue;
          const hitTop = u.type === 4 ? u.y - 21 : u.y - 14;
          const hitHalfW = u.type === 4 ? 6.5 : 4.8;
          if (Math.abs(px - u.x) < hitHalfW && py >= hitTop && py <= u.y + 1) {
            impactX = gx;
            impactY = gy;
            hit = true;
            break;
          }
        }
        if (hit) break;

        // 2. Stop at enemy castle rooms
        for (const slot of castleSlots) {
          if (!slot.alive || slot.side === t.side || slot.y < 0) continue;
          if (Math.abs(px - slot.x) < 6 && py >= slot.y - 15 && py <= slot.y + 1) {
            impactX = gx;
            impactY = gy;
            hit = true;
            break;
          }
        }
        if (hit) break;

        // 3. Stop at enemy gate
        const enemyGate = gates[1 - t.side];
        if (enemyGate && enemyGate.hp > 0 && Math.abs(gx - enemyGate.x) <= 2 && gy >= GROUND_Y - 18 && gy <= GROUND_Y) {
          impactX = gx;
          impactY = gy;
          hit = true;
          break;
        }

        // 4. Stop at solid terrain & enemy castle blocks
        const cell = grid[idx(gx, gy)];
        const isOwnCastle = (t.side === 0 && isBlueBlock(cell)) || (t.side === 1 && isRedBlock(cell));
        if (isSolidTerrain(cell) && !(isOwnCastle && grace > 0)) {
          impactX = gx;
          impactY = gy;
          hit = true;
          break;
        }
      }

      arcPts.push({ x: px, y: py, dist: totalDist });
      if (hit) break;
      pvy += isBoulder ? 0.16 : 0.11;
    }

    // Walk arc by constant pixel distance (18px spacing, gliding at 0.35 px/frame)
    ctx.fillStyle = isActivelyAiming ? "#fef08a" : tc.light;
    const dotSpacing = 18;
    const travelOffset = (frameCount * 0.35) % dotSpacing;
    let segIdx = 0;

    for (let d = travelOffset; d < totalDist - 3; d += dotSpacing) {
      while (segIdx < arcPts.length - 2 && arcPts[segIdx + 1].dist < d) {
        segIdx++;
      }
      const p0 = arcPts[segIdx];
      const p1 = arcPts[segIdx + 1] || p0;
      const segLen = Math.max(0.001, p1.dist - p0.dist);
      const tLerp = Math.max(0, Math.min(1, (d - p0.dist) / segLen));
      const gx = Math.round(p0.x + (p1.x - p0.x) * tLerp);
      const gy = Math.round(p0.y + (p1.y - p0.y) * tLerp);
      if (inBounds(gx, gy)) {
        ctx.fillRect(gx, gy, isActivelyAiming ? 2 : 1, 1);
      }
    }

    // Single crisp 2x2 glowing dot at the exact landing point
    if (impactX >= 0 && impactY >= 0 && inBounds(impactX, impactY)) {
      ctx.fillStyle = isActivelyAiming ? "#facc15" : tc.glow;
      ctx.fillRect(impactX - 1, impactY - 1, 2, 2);
    }
  },

  drawCastleSlots(ctx) {
    for (const s of castleSlots) {
      if (s.y < 0) continue;
      const sx = Math.round(s.x);
      const sy = Math.round(s.y);
      const tc = getTeamColors(s.side);

      if (s.alive) {
        ctx.fillStyle = tc.dark;
        ctx.fillRect(sx - 6, sy, 13, 1);
        ctx.fillStyle = tc.glow;
        ctx.fillRect(sx - 4, sy, 9, 1);
      }

      if (buildMode) {
        ctx.strokeStyle = tc.glow;
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - 6.5, sy - 16.5, 13, 16);
      }

      if (!s.alive) {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(sx - 5, sy - 2, 10, 2);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(sx - 2, sy - 2, 4, 1);
        continue;
      }

      if (s.kind === "gold") {
        ctx.fillStyle = "#451a03";
        ctx.fillRect(sx - 5, sy - 7, 10, 7);
        ctx.fillStyle = "#92400e";
        ctx.fillRect(sx - 4, sy - 6, 8, 5);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(sx - 5, sy - 7, 10, 1);
        ctx.fillRect(sx - 5, sy - 4, 10, 1);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(sx - 1, sy - 5, 2, 2);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(sx - 4, sy - 9, 8, 2);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(sx - 2, sy - 9, 2, 1);
      } else if (s.kind === "food") {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(sx - 5, sy - 9, 6, 9);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(sx - 4, sy - 9, 4, 9);
        ctx.fillStyle = "#334155";
        ctx.fillRect(sx - 5, sy - 8, 6, 1);
        ctx.fillRect(sx - 5, sy - 3, 6, 1);
        ctx.fillStyle = "#d97706";
        ctx.fillRect(sx + 1, sy - 6, 5, 6);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(sx + 2, sy - 5, 3, 4);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(sx + 2, sy - 7, 3, 1);
      } else if (s.kind === "men") {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(sx - 5, sy - 13, 1, 13);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(sx - 5, sy - 14, 1, 1);
        ctx.fillStyle = tc.main;
        ctx.fillRect(sx - 4, sy - 13, 4, 8);
        ctx.fillStyle = tc.glow;
        ctx.fillRect(sx - 3, sy - 12, 2, 5);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(sx + 1, sy - 9, 5, 1);
        ctx.fillRect(sx + 1, sy - 9, 1, 9);
        ctx.fillRect(sx + 5, sy - 9, 1, 9);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(sx + 2, sy - 12, 1, 11);
        ctx.fillRect(sx + 4, sy - 11, 1, 10);
      } else if (s.kind === "troop" && s.unitType >= 0) {
        this.drawUnitSprite(ctx, {
          side: s.side,
          type: s.unitType,
          x: s.x,
          y: s.y,
          hp: s.hp,
          maxHp: s.maxHp,
          swingTimer: 0,
          swingMax: 10,
          hitFlash: 0,
          anim: 0,
          carryingFlag: false,
          returningHome: false,
          isRoomGarrison: true
        });
        continue;
      }

      if (s.hp < s.maxHp) {
        ctx.fillStyle = "rgba(15,23,42,0.85)";
        ctx.fillRect(sx - 5, sy - 15, 10, 2);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(sx - 4, sy - 14, Math.max(1, Math.round((s.hp / s.maxHp) * 8)), 1);
      }
    }
  },
  drawUnitShadow(ctx, ux, uy, halfW) {
    ctx.fillStyle = "rgba(9, 13, 22, 0.45)";
    ctx.fillRect(ux - halfW, uy, halfW * 2, 1);
    ctx.fillRect(ux - halfW + 1, uy + 1, (halfW - 1) * 2, 1);
  },

  drawUnitSprite(ctx, u) {
    if (u.hitFlash > 0) u.hitFlash--;
    const isAttacking = u.swingTimer > 0;
    const dir = (u.carryingFlag || u.recoveringOwnFlag || u.returningHome) ? (u.side === 0 ? -1 : 1) : (u.side === 0 ? 1 : -1);
    const lunge = isAttacking ? dir * 2 : 0;
    const ux = Math.round(u.x) + lunge;
    const uy = Math.round(u.y);
    const step = u.isRoomGarrison ? 0 : Math.round(Math.sin(u.anim) * 1.4);
    const bob = u.isRoomGarrison ? 0 : Math.abs(Math.round(Math.cos(u.anim) * 0.8));
    const tc = getTeamColors(u.side);

    if (!u.isRoomGarrison) {
      this.drawUnitShadow(ctx, ux, uy, u.isKing ? 5 : u.type === 4 ? 7 : u.type === 3 ? 8 : 4);
    }

    if (u.isKing && !u.isRoomGarrison) {
      const pulse = (frameCount >> 3) % 2 === 0;
      const swingProg = isAttacking ? 1 - u.swingTimer / (u.swingMax || 10) : 0;
      const windUp = isAttacking && swingProg < 0.48;
      const slamDown = isAttacking && swingProg >= 0.48;

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(ux - 2 + step, uy - 2, 2, 2);
      ctx.fillRect(ux + 1 - step, uy - 2, 2, 2);

      ctx.fillStyle = "#090d16";
      ctx.fillRect(ux - 4, uy - 13 - bob, 9, 11);

      ctx.fillStyle = u.hitFlash > 0 ? "#ffffff" : "#92400e";
      ctx.fillRect(ux - 3, uy - 13 - bob, 7, 10);

      ctx.fillStyle = u.hitFlash > 0 ? "#fef08a" : "#d97706";
      ctx.fillRect(ux - 3, uy - 13 - bob, 2, 10);
      ctx.fillRect(ux + 2, uy - 13 - bob, 2, 10);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(ux - 3, uy - 13 - bob, 7, 2);

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(ux - 1, uy - 12 - bob, 3, 10);
      ctx.fillStyle = "#334155";
      ctx.fillRect(ux - 1, uy - 12 - bob, 3, 2);

      ctx.fillStyle = "#090d16";
      ctx.fillRect(ux - 3, uy - 17 - bob, 7, 4);

      ctx.fillStyle = "#d97706";
      ctx.fillRect(dir === 1 ? ux - 3 : ux + 1, uy - 16 - bob, 3, 4);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(ux - 2, uy - 17 - bob, 5, 2);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(ux - 1, uy - 17 - bob, 3, 1);

      ctx.fillStyle = "#d97706";
      ctx.fillRect(ux + dir, uy - 15 - bob, 2, 1);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(ux + dir, uy - 14 - bob, 2, 2);

      const swX = ux + dir;
      if (windUp) {
        const upX = ux + dir * 2;
        const upY = uy - 14 - bob;
        ctx.fillStyle = "#facc15";
        ctx.fillRect(upX - 1, upY, 3, 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(upX, upY - 9, 1, 9);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(upX + dir, upY - 7, 1, 6);
      } else if (slamDown) {
        const slX = ux + dir * 4;
        const slY = uy - 11 - bob;
        ctx.fillStyle = "#facc15";
        ctx.fillRect(slX - 1, slY, 3, 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(slX, slY + 1, 1, 9);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(slX + dir, slY + 1, 1, 7);
        ctx.fillStyle = "rgba(254, 240, 138, 0.85)";
        ctx.fillRect(slX - 2, uy - 2, 5, 2);
      } else {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(swX, uy - 13 - bob, 1, 1);
        ctx.fillStyle = "#fde68a";
        ctx.fillRect(swX - 1, uy - 12 - bob, 3, 1);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(swX - 2, uy - 11 - bob, 5, 1);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(swX - 1, uy - 11 - bob, 3, 1);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(swX - 1, uy - 10 - bob, 3, 7);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(swX, uy - 10 - bob, 1, 8);
        if (pulse) {
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(swX, uy - 9 - bob, 1, 3);
        }
      }

      ctx.fillStyle = "#090d16";
      ctx.fillRect(ux - 7, uy - 21 - bob, 15, 3);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(ux - 6, uy - 20 - bob, Math.max(1, Math.round((u.hp / u.maxHp) * 13)), 1);
      return;
    }

    getClan(sideClans[u.side]).drawUnit(ctx, u, ux, uy, dir, step, bob, isAttacking, tc);
  },

  render(ctx) {
    const data = imgData.data;
    const center = W / 2;
    const clan0 = getClan(sideClans[0]);
    const clan1 = getClan(sideClans[1]);
    const mapObj = getMap(currentMap);
    const theme = mapObj.skyTheme || "day";

    for (let i = 0; i < grid.length; i++) {
      let el = grid[i];
      const p = i * 4;
      const v = (colorVar[i] % 20) - 10;
      const x = i % W;
      const y = Math.floor(i / W);

      if (isBlueBlock(el) || isRedBlock(el) || (el === STONE_DARK && y < GROUND_Y - 68) || el === TORCH) {
        const below = y + 1 < H ? grid[i + W] : DIRT;
        const above = y > 0 ? grid[i - W] : EMPTY;
        const left = x > 0 ? grid[i - 1] : EMPTY;
        const right = x + 1 < W ? grid[i + 1] : EMPTY;
        if (el === STONE_DARK && y < GROUND_Y - 68) {
          if (left === EMPTY || right === EMPTY) { grid[i] = EMPTY; el = EMPTY; }
        } else if (el === TORCH) {
          if (above === EMPTY) { grid[i] = EMPTY; el = EMPTY; }
        } else if (below === EMPTY && left === EMPTY && right === EMPTY) {
          grid[i] = EMPTY;
          el = EMPTY;
        }
      }

      if (el === EMPTY && window.CastleBackGrid && window.CastleBackGrid[i]) {
        el = window.CastleBackGrid[i];
      }

      if (el === EMPTY) {
        const farHill = 92 + Math.round(Math.sin(x * 0.022) * 8 + Math.cos(x * 0.05) * 4);
        const nearHill = 114 + Math.round(Math.cos(x * 0.03 + 1) * 6);
        const inRiver = mapObj.hasRiver && x >= 170 && x <= 230 && y >= GROUND_Y - 1;

        const rDist = Math.hypot(x - center, y - 135);
        const inRainbow = theme === "day" && y < nearHill && rDist > 86 && rDist < 91;

        if (inRiver) {
          const liq = mapObj.liquidColor || [38, 145, 225];
          const shimmer = ((x + Math.floor(frameCount * 0.25)) % 9 === 0 && y === GROUND_Y) ? 28 : 0;
          data[p] = Math.min(255, liq[0] + shimmer);
          data[p + 1] = Math.min(255, liq[1] + shimmer);
          data[p + 2] = Math.min(255, liq[2] + shimmer);
        } else if (y > nearHill) {
          const pine = ((x * 7 + y) % 13 === 0) ? -14 : 0;
          if (theme === "volcano") { data[p] = 58 + pine; data[p + 1] = 32 + pine; data[p + 2] = 36 + pine; }
          else if (theme === "arctic") { data[p] = 195 + pine; data[p + 1] = 225 + pine; data[p + 2] = 245 + pine; }
          else if (theme === "sunset") { data[p] = 145 + pine; data[p + 1] = 92 + pine; data[p + 2] = 48 + pine; }
          else if (theme === "night" || theme === "storm") { data[p] = 26 + pine; data[p + 1] = 54 + pine; data[p + 2] = 44 + pine; }
          else { data[p] = 52 + pine; data[p + 1] = 128 + pine; data[p + 2] = 58 + pine; }
        } else if (y > farHill) {
          if (theme === "volcano") { data[p] = 75; data[p + 1] = 38; data[p + 2] = 42; }
          else if (theme === "arctic") { data[p] = 165; data[p + 1] = 205; data[p + 2] = 235; }
          else if (theme === "sunset") { data[p] = 168; data[p + 1] = 104; data[p + 2] = 58; }
          else if (theme === "night" || theme === "storm") { data[p] = 34; data[p + 1] = 64; data[p + 2] = 58; }
          else { data[p] = 68; data[p + 1] = 135; data[p + 2] = 88; }
        } else if (inRainbow) {
          data[p] = 110 + Math.round((rDist - 86) * 16);
          data[p + 1] = 165;
          data[p + 2] = 225;
        } else {
          if (theme === "volcano") {
            data[p] = 85 + Math.floor(y * 0.9); data[p + 1] = 24 + Math.floor(y * 0.35); data[p + 2] = 32;
          } else if (theme === "arctic") {
            const aurora = (y > 18 && y < 44 && Math.sin(x * 0.04 + y * 0.2 + frameCount * 0.02) > 0.3) ? 45 : 0;
            data[p] = 32; data[p + 1] = 78 + aurora + Math.floor(y * 0.5); data[p + 2] = 135 + Math.floor(y * 0.4);
          } else if (theme === "storm") {
            data[p] = 36 + Math.floor(y * 0.25); data[p + 1] = 46 + Math.floor(y * 0.3); data[p + 2] = 66 + Math.floor(y * 0.35);
          } else if (theme === "sunset") {
            data[p] = 215 + Math.floor(y * 0.35); data[p + 1] = 95 + Math.floor(y * 0.75); data[p + 2] = 65;
          } else if (theme === "night") {
            const star = (currentMap !== "swamp" && (x * 29 + y * 53) % 397 === 0) ? 160 : 0;
            data[p] = 14 + star; data[p + 1] = 22 + star; data[p + 2] = 44 + star + Math.floor(y * 0.2);
          } else {
            data[p] = 64 + Math.floor(y * 0.45); data[p + 1] = 135 + Math.floor(y * 0.55); data[p + 2] = 205 + Math.floor(y * 0.25);
          }
        }
      } else if (el === B_BACK || el === R_BACK) {
        const trim = (y % 10 === 0) ? -10 : 0;
        data[p] = 78 + v + trim; data[p + 1] = 56 + v + trim; data[p + 2] = 42 + trim;
      } else if (el === STONE_DARK) {
        const inGateTunnel = (Math.abs(x - 75) <= 3 || Math.abs(x - (W - 75)) <= 3) && y >= GROUND_Y - 19;
        const row = Math.floor(y / 2);
        const offset = (row % 2) * 2;
        const mortar = ((x + offset) % 3 === 0 || y % 2 === 0) ? -11 : 0;
        const grain = (((x * 13 + y * 7) % 9) - 4);
        const shade = inGateTunnel ? -36 : 0;
        data[p] = Math.max(20, 98 + grain + mortar + shade);
        data[p + 1] = Math.max(24, 106 + grain + mortar + shade);
        data[p + 2] = Math.max(32, 120 + grain + mortar + shade);
      } else if (el === DIRT) {
        data[p] = 102 + v; data[p + 1] = 64 + v; data[p + 2] = 34;
      } else if (el === GRASS) {
        data[p] = 46 + v; data[p + 1] = 168 + v; data[p + 2] = 68;
      } else if (el === BRIDGE) {
        const plank = (x % 3 === 0) ? -22 : 8;
        data[p] = 148 + plank; data[p + 1] = 92 + plank; data[p + 2] = 42;
      } else if (el === B_STONE || el === R_STONE || el === MAP_STONE) {
        const mortar = ((x % 4 === 0 && y % 2 === 0) || (y % 4 === 0)) ? -14 : 0;
        const tint = el === MAP_STONE ? -12 : 0;
        data[p] = 142 + v + mortar + tint; data[p + 1] = 152 + v + mortar + tint; data[p + 2] = 168 + v + mortar + tint;
      } else if (el === B_WOOD || el === R_WOOD) {
        data[p] = 158 + v; data[p + 1] = 100 + v; data[p + 2] = 44;
      } else if (el === TORCH) {
        data[p] = 255; data[p + 1] = 175 + Math.floor(Math.random() * 80); data[p + 2] = 40;
      } else if (el === B_ROOF) {
        const rgb = clan0.roofRgb(0, v);
        data[p] = rgb[0]; data[p + 1] = rgb[1]; data[p + 2] = rgb[2];
      } else if (el === R_ROOF) {
        const rgb = clan1.roofRgb(1, v);
        data[p] = rgb[0]; data[p + 1] = rgb[1]; data[p + 2] = rgb[2];
      } else if (el === RUBBLE) {
        data[p] = 105 + v; data[p + 1] = 110 + v; data[p + 2] = 120 + v;
      } else if (el === FIRE) {
        data[p] = 255; data[p + 1] = 110 + Math.floor(Math.random() * 110); data[p + 2] = 20;
      } else if (el === SMOKE) {
        data[p] = 120; data[p + 1] = 130; data[p + 2] = 145;
      }
      data[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);

    this.drawSecretTowerRooms(ctx);

    if (theme === "day" || theme === "sunset") {
      ctx.fillStyle = theme === "sunset" ? "rgba(254, 215, 170, 0.45)" : "rgba(255, 255, 255, 0.55)";
      const c1x = Math.floor((frameCount * 0.08 + 80) % (W + 60)) - 30;
      const c2x = Math.floor((frameCount * 0.05 + 240) % (W + 60)) - 30;
      ctx.fillRect(c1x, 18, 22, 4);
      ctx.fillRect(c1x + 4, 15, 14, 3);
      ctx.fillRect(c2x, 28, 18, 3);
      ctx.fillRect(c2x + 3, 26, 11, 2);
    }

    if (typeof mapObj.drawOverlay === "function") mapObj.drawOverlay(ctx, getSharedApi());

    this.drawBendingGate(ctx, gates[0]);
    this.drawBendingGate(ctx, gates[1]);
    this.drawCastleSlots(ctx);

    for (const f of flags) {
      if (f.x < 0) continue;
      const fx = Math.round(f.x);
      const fy = Math.round(f.y);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(fx, fy, 1, 12);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(fx, fy - 1, 1, 1);
      ctx.fillStyle = getTeamColors(f.side).glow;
      ctx.fillRect(fx + (f.side === 0 ? 1 : -5), fy, 5, 4);
    }

    for (const u of units) {
      this.drawUnitSprite(ctx, u);
    }

    this.drawCrossbowTower(ctx, towers[0]);
    this.drawCrossbowTower(ctx, towers[1]);

    for (const p of projectiles) {
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      const pStyle = (p.ammoCfg && p.ammoCfg.style) || p.rangedStyle || "bolt";

      if (pStyle === "fire_boulder") {
        ctx.fillStyle = "#ea580c";
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(px - 1, py - 1, 3, 3);
      } else if (pStyle === "boulder") {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(px - 1, py - 1, 3, 3);
      } else if (pStyle === "fire") {
        ctx.fillStyle = "#f97316";
        ctx.fillRect(px - 2, py - 2, 4, 4);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(px - 1, py - 1, 2, 2);
      } else if (pStyle === "axe") {
        const phase = (frameCount >> 1) % 4;
        ctx.fillStyle = "#78350f";
        if (phase === 0 || phase === 2) {
          ctx.fillRect(px, py - 2, 1, 5);
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(px - 2, py - 2, 5, 2);
        } else {
          ctx.fillRect(px - 2, py, 5, 1);
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(px + (phase === 1 ? 1 : -2), py - 2, 2, 5);
        }
      } else if (pStyle === "javelin") {
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - p.vx * 2.2, py - p.vy * 2.2);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(px - 1, py - 1, 2, 2);
      } else if (p.fromUnit) {
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - p.vx * 1.3, py - p.vy * 1.3);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(px, py, 1, 1);
      } else {
        ctx.strokeStyle = getTeamColors(p.side).glow;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - p.vx * 1.3, py - p.vy * 1.3);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }

    for (let i = puffs.length - 1; i >= 0; i--) {
      const pf = puffs[i];
      pf.life--;
      pf.y -= 0.25;
      ctx.fillStyle = pf.color;
      ctx.fillRect(Math.round(pf.x) - 2, Math.round(pf.y) - 2, 4, 4);
      if (pf.life <= 0) puffs.splice(i, 1);
    }
  }
};