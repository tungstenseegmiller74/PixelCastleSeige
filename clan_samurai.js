registerClan({
  id: "samurai",
  name: "Crimson Samurai",
  winTitle: () => "CRIMSON SAMURAI WIN!",
  roofRgb: (side, v) => [155 + v, 24, 38],
  colors: side => ({
    main: "#991b1b",
    dark: "#7f1d1d",
    glow: "#fb7185",
    light: "#fecdd3",
    label: side === 0 ? "P1 SAMURAI" : "P2 SAMURAI",
    ammoLbl: "Samurai Ammo:",
    troopLbl: "Samurai Troops:",
    badgeClass: "samurai-badge",
    panelClass: "samurai-panel",
    hudClass: "samurai-hud",
    selClass: "samurai-sel"
  }),
  bonus: {
    foodRateMult: 1.05,
    wallArmor: 1.05,
    fireSpreadChance: 0.055
  },
  ammo: [
    { name: "Arrow",       cd: 23,  speedMult: 1.18, dmg: 24, blastR: 2, fire: false, count: 1, style: "bolt" },
    { name: "Flame Wave",  cd: 74,  speedMult: 1.04, dmg: 14, blastR: 3, fire: true,  count: 3, style: "fire",
      onImpact(api, x, y) { PhysicsEngine.spawnFirePool(api, x, y, 5); }
    },
    { name: "Bomb Arrow",  cd: 105, speedMult: 0.90, dmg: 54, blastR: 5, fire: true,  count: 1, style: "fire_boulder" },
    { name: "Fire Volley", cd: 94,  speedMult: 1.05, dmg: 13, blastR: 2, fire: true,  count: 4, style: "fire" }
  ],
  units: [
    { name: "Samurai",    food: 10, men: 1, hp: 64,  speed: 0.50, range: 12,  dmg: 11, gateDmg: 12, cd: 22,  rangedType: null },
    { name: "Fire Arch",  food: 15, men: 1, hp: 44,  speed: 0.37, range: 235, dmg: 9,  gateDmg: 2,  cd: 44,  rangedType: "fire_arrow" },
    { name: "Tate Wall",  food: 18, men: 1, hp: 135, speed: 0.28, range: 10,  dmg: 6,  gateDmg: 9,  cd: 28,  rangedType: null },
    { name: "Hwacha",     food: 26, men: 1, hp: 95,  speed: 0.19, range: 235, dmg: 8,  gateDmg: 3,  cd: 145, rangedType: "hwacha_volley" },
    { name: "Shogun",     food: 38, men: 3, hp: 330, speed: 0.24, range: 18,  dmg: 22, gateDmg: 36, cd: 27,  rangedType: null }
  ],
  onUnitStep(api, u) {
    for (const enemy of api.units) {
      if (enemy.side === u.side || enemy.hp <= 0) continue;
      if (enemy.burnTimer && enemy.burnTimer > 0) {
        enemy.burnTimer--;
        if (enemy.burnTimer % 18 === 0) {
          enemy.hp -= 3;
          enemy.hitFlash = 2;
          api.addPuff(enemy.x, enemy.y - 9, "#f97316");
        }
      }
    }
    if (u.type === 3 && u.hwachaQueue && u.hwachaQueue > 0) {
      u.hwachaTick = (u.hwachaTick || 0) + 1;
      if (u.hwachaTick % 3 === 0) {
        const shotNum = 10 - u.hwachaQueue;
        u.hwachaQueue--;
        u.swingTimer = 5;
        api.SFX.shoot(0);
        const dir = u.side === 0 ? 1 : -1;
        const startX = u.x + dir * 5;
        const startY = u.y - 11;
        const baseTargetX = u.hwachaTargetX || (u.x + dir * 130);
        const spreadOffset = (shotNum - 4.5) * 9.5 + (Math.random() * 6 - 3);
        const aimX = Math.max(20, Math.min(api.W - 20, baseTargetX + spreadOffset));
        const dist = Math.abs(aimX - startX);
        const flightFrames = Math.max(12, Math.min(44, Math.round(dist / 4.8) + (shotNum % 3)));
        const dx = aimX - startX;
        const dy = (api.GROUND_Y - 6) - startY;
        const gravity = 0.085;
        api.projectiles.push({
          side: u.side,
          ammo: 0,
          ammoCfg: { style: "fire", fire: true, blastR: 2 },
          fromUnit: true,
          burnDuration: 95,
          rangedStyle: "fire",
          x: startX,
          y: startY,
          vx: dx / flightFrames,
          vy: (dy / flightFrames) - 0.5 * gravity * flightFrames,
          dmg: 8,
          radius: 0,
          grace: 6
        });
      }
    }
  },
  drawUnit(ctx, u, ux, uy, dir, step, bob, isAttacking, tc) {
    const flash = u.hitFlash > 0;
    const crimson = "#991b1b";
    const crimsonDark = "#7f1d1d";
    const crimsonBright = "#e11d48";
    const goldTrim = "#fde047";
    const armorBlack = "#0f172a";
    const steelGray = "#64748b";

    // TYPE 4: SHOGUN BOSS
    if (u.type === 4) {
      const scale = u.isRoomGarrison ? 0.72 : 1.05;
      const slashPhase = isAttacking ? (1 - u.swingTimer / (u.swingMax || 12)) : 0;
      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(scale, scale);

      const banX = dir > 0 ? -8 : 7;
      ctx.fillStyle = "#78350f";
      ctx.fillRect(banX, -29 + bob, 1, 21);
      ctx.fillStyle = crimson;
      ctx.fillRect(dir > 0 ? banX - 4 : banX + 1, -28 + bob, 4, 11);
      ctx.fillStyle = crimsonBright;
      ctx.fillRect(dir > 0 ? banX - 3 : banX + 1, -27 + bob, 3, 9);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(dir > 0 ? banX - 3 : banX + 2, -26 + bob, 2, 2);
      ctx.fillRect(dir > 0 ? banX - 3 : banX + 2, -22 + bob, 2, 2);

      ctx.fillStyle = flash ? "#ffffff" : armorBlack;
      ctx.fillRect(-5 + step, -7, 4, 7);
      ctx.fillStyle = flash ? "#ffffff" : crimsonDark;
      ctx.fillRect(1 - step, -7, 4, 7);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(-5 + step, -3, 4, 1);
      ctx.fillRect(1 - step, -3, 4, 1);

      ctx.fillStyle = crimson;
      ctx.fillRect(-7, -9 + bob, 14, 3);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(-7, -7 + bob, 14, 1);

      ctx.fillStyle = flash ? "#ffffff" : armorBlack;
      ctx.fillRect(-6, -17 + bob, 12, 8);
      ctx.fillStyle = flash ? "#ffffff" : crimson;
      ctx.fillRect(dir > 0 ? -2 : -5, -16 + bob, 7, 6);
      ctx.fillStyle = flash ? "#ffffff" : crimsonBright;
      ctx.fillRect(dir > 0 ? -1 : -4, -15 + bob, 5, 4);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(-5, -15 + bob, 10, 1);
      ctx.fillRect(-5, -12 + bob, 10, 1);

      ctx.fillStyle = armorBlack;
      ctx.fillRect(-8, -18 + bob, 4, 6);
      ctx.fillRect(4, -18 + bob, 4, 6);
      ctx.fillStyle = crimsonBright;
      ctx.fillRect(-8, -17 + bob, 4, 2);
      ctx.fillRect(4, -17 + bob, 4, 2);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(-8, -14 + bob, 4, 1);
      ctx.fillRect(4, -14 + bob, 4, 1);

      const headX = dir > 0 ? -4 : -5;
      ctx.fillStyle = armorBlack;
      ctx.fillRect(headX - 1, -21 + bob, 11, 3);
      ctx.fillRect(headX + 1, -23 + bob, 7, 3);
      ctx.fillStyle = crimsonBright;
      ctx.fillRect(headX, -21 + bob, 9, 1);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(headX - 1, -25 + bob, 2, 3);
      ctx.fillRect(headX + 8, -25 + bob, 2, 3);
      ctx.fillRect(headX + 3, -24 + bob, 3, 2);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(dir > 0 ? headX + 5 : headX + 1, -19 + bob, 2, 1);
      ctx.fillStyle = crimson;
      ctx.fillRect(dir > 0 ? headX + 4 : headX + 1, -18 + bob, 4, 2);

      if (isAttacking && slashPhase > 0.3) {
        const sx = dir > 0 ? 4 : -22;
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(sx, -11, 18, 2);
        ctx.fillStyle = crimsonBright;
        ctx.fillRect(dir > 0 ? sx + 12 : sx - 2, -15, 8, 9);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dir > 0 ? sx + 16 : sx - 1, -14, 2, 7);
      } else {
        const sx = dir > 0 ? 4 : -6;
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(sx, -27 + bob, 2, 14);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(dir > 0 ? sx + 1 : sx, -26 + bob, 1, 12);
        ctx.fillStyle = goldTrim;
        ctx.fillRect(sx - 1, -13 + bob, 4, 1);
      }

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 29, u.hp, u.maxHp, tc.glow);
      return;
    }

    // TYPE 3: HWACHA ROCKET-ARROW CART (Pixel-Aligned 45° Beam, Box & Parallel Arrows)
    if (u.type === 3) {
      const scale = u.isRoomGarrison ? 0.78 : 1.0;
      const wheelSpin = Math.floor(u.anim * 2) % 2;
      const recoil = isAttacking ? -dir * 1 : 0;

      ctx.save();
      ctx.translate(ux + recoil, uy);
      ctx.scale(scale * dir, scale);

      ctx.fillStyle = "#451a03";
      for (let s = 0; s <= 11; s++) {
        ctx.fillRect(-7 + s, -2 - s, 2, 2);
      }
      ctx.fillStyle = "#78350f";
      ctx.fillRect(3, -10, 2, 7);

      const rows = [
        { bx: -2, by: -11 },
        { bx: -1, by: -10 },
        { bx:  0, by:  -9 }
      ];

      ctx.fillStyle = "#fde68a";
      for (const r of rows) {
        for (let t = 1; t <= 4; t++) {
          ctx.fillRect(r.bx - t, r.by + t, 1, 1);
        }
      }

      ctx.fillStyle = flash ? "#ffffff" : "#92400e";
      for (const r of rows) {
        ctx.fillRect(r.bx, r.by - 2, 3, 3);
      }
      ctx.fillStyle = crimson;
      for (const r of rows) {
        ctx.fillRect(r.bx + 2, r.by - 2, 1, 2);
      }

      ctx.fillStyle = isAttacking ? "#fef08a" : "#e11d48";
      for (const r of rows) {
        ctx.fillRect(r.bx + 3, r.by - 3, 1, 1);
        ctx.fillRect(r.bx + 4, r.by - 4, 1, 1);
      }

      ctx.fillStyle = "#451a03";
      ctx.fillRect(1, -6, 6, 6);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(2, -5, 4, 4);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(3, -4, 2, 2);
      ctx.fillStyle = "#f59e0b";
      if (wheelSpin === 0) {
        ctx.fillRect(3, -5, 1, 4);
        ctx.fillRect(2, -4, 4, 1);
      } else {
        ctx.fillRect(2, -5, 1, 1);
        ctx.fillRect(5, -2, 1, 1);
      }
      ctx.fillStyle = goldTrim;
      ctx.fillRect(3, -4, 1, 1);

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 17, u.hp, u.maxHp, tc.glow);
      return;
    }

    // Legs (Armored Greaves / Suneate)
    ctx.fillStyle = armorBlack;
    ctx.fillRect(ux - 2 + step, uy - 3, 2, 3);
    ctx.fillStyle = crimsonDark;
    ctx.fillRect(ux + 1 - step, uy - 3, 2, 3);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(ux - 2 + step, uy - 2, 2, 1);
    ctx.fillRect(ux + 1 - step, uy - 2, 2, 1);

    // TYPE 1: SAMURAI FIRE ARCHER
    if (u.type === 1) {
      ctx.fillStyle = flash ? "#ffffff" : crimson;
      ctx.fillRect(ux - 3, uy - 9 + bob, 6, 6);
      ctx.fillStyle = armorBlack;
      ctx.fillRect(ux - 3, uy - 6 + bob, 6, 2);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(dir > 0 ? ux - 1 : ux, uy - 9 + bob, 1, 4);

      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(ux - 2, uy - 12 + bob, 4, 3);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(dir > 0 ? ux + 1 : ux - 2, uy - 11 + bob, 1, 1);
      ctx.fillStyle = armorBlack;
      ctx.fillRect(ux - 4, uy - 13 + bob, 8, 1);
      ctx.fillRect(ux - 3, uy - 14 + bob, 6, 1);
      ctx.fillStyle = crimsonBright;
      ctx.fillRect(ux - 2, uy - 14 + bob, 4, 1);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(ux - 1, uy - 15 + bob, 2, 1);

      const qx = dir > 0 ? ux - 5 : ux + 3;
      ctx.fillStyle = "#78350f";
      ctx.fillRect(qx, uy - 10 + bob, 2, 5);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(qx, uy - 12 + bob, 2, 2);

      const bowX = dir > 0 ? ux + 4 : ux - 5;
      ctx.fillStyle = "#92400e";
      ctx.fillRect(bowX, uy - 15 + bob, 1, 10);
      ctx.fillRect(dir > 0 ? bowX - 1 : bowX + 1, uy - 16 + bob, 1, 1);
      ctx.fillRect(dir > 0 ? bowX - 1 : bowX + 1, uy - 5 + bob, 1, 1);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(dir > 0 ? bowX - 1 : bowX + 1, uy - 15 + bob, 1, 10);
      if (isAttacking) {
        ctx.fillStyle = "#f97316";
        ctx.fillRect(dir > 0 ? bowX + 1 : bowX - 2, uy - 11 + bob, 2, 2);
        ctx.fillStyle = goldTrim;
        ctx.fillRect(dir > 0 ? bowX + 2 : bowX - 3, uy - 11 + bob, 1, 1);
      }
    } else {
      // TYPE 0: SAMURAI SWORDSMAN & TYPE 2: TATE SHIELD BEARER
      ctx.fillStyle = flash ? "#ffffff" : armorBlack;
      ctx.fillRect(ux - 3, uy - 9 + bob, 6, 6);
      ctx.fillStyle = flash ? "#ffffff" : crimson;
      ctx.fillRect(dir > 0 ? ux - 1 : ux - 2, uy - 9 + bob, 3, 5);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(ux - 3, uy - 7 + bob, 6, 1);
      ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);

      const sodeX = dir > 0 ? ux - 4 : ux + 2;
      ctx.fillStyle = crimsonBright;
      ctx.fillRect(sodeX, uy - 9 + bob, 2, 3);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(sodeX, uy - 8 + bob, 2, 1);

      ctx.fillStyle = armorBlack;
      ctx.fillRect(ux - 4, uy - 12 + bob, 8, 2);
      ctx.fillRect(ux - 3, uy - 14 + bob, 6, 2);
      ctx.fillStyle = crimsonBright;
      ctx.fillRect(ux - 3, uy - 12 + bob, 6, 1);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(dir > 0 ? ux + 1 : ux - 2, uy - 15 + bob, 2, 2);
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 11 + bob, 2, 1);
      ctx.fillStyle = crimsonDark;
      ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 10 + bob, 2, 1);

      if (u.type === 2) {
        const bashShift = isAttacking ? dir * 2 : 0;
        const shX = (dir > 0 ? ux + 1 : ux - 6) + bashShift;
        const shY = uy - 13 + bob;
        ctx.fillStyle = "#78350f";
        ctx.fillRect(shX, shY, 5, 11);
        ctx.fillStyle = steelGray;
        ctx.fillRect(shX + 1, shY + 1, 3, 9);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(shX + 1, shY + 3, 3, 1);
        ctx.fillRect(shX + 1, shY + 7, 3, 1);
        ctx.fillStyle = goldTrim;
        ctx.fillRect(shX + 2, shY + 5, 1, 1);
        if (isAttacking) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(dir > 0 ? shX + 5 : shX - 1, shY + 2, 1, 7);
        }
      } else {
        if (isAttacking) {
          const sx = dir > 0 ? ux + 3 : ux - 12;
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(sx, uy - 9 + bob, 9, 1);
          ctx.fillStyle = crimsonBright;
          ctx.fillRect(dir > 0 ? sx + 7 : sx - 1, uy - 12 + bob, 3, 6);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(dir > 0 ? sx + 9 : sx - 1, uy - 11 + bob, 1, 4);
        } else {
          const sx = dir > 0 ? ux + 2 : ux - 4;
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(sx, uy - 17 + bob, 1, 9);
          ctx.fillStyle = goldTrim;
          ctx.fillRect(sx - 1, uy - 8 + bob, 3, 1);
        }
      }
    }

    if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 19, u.hp, u.maxHp, tc.glow);
  }
});