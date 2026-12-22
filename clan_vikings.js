registerClan({
  id: "vikings",
  name: "Norse Vikings",
  winTitle: () => "NORSE VIKINGS WIN!",
  roofRgb: (side, v) => [118 + v, 36, 195 + v],
  colors: side => ({
    main: "#7c3aed",
    dark: "#5b21b6",
    glow: "#c084fc",
    light: "#e9d5ff",
    label: side === 0 ? "P1 VIKINGS" : "P2 VIKINGS",
    ammoLbl: "Viking Ammo:",
    troopLbl: "Viking Troops:",
    badgeClass: "viking-badge",
    panelClass: "viking-panel",
    hudClass: "viking-hud",
    selClass: "viking-sel"
  }),
  bonus: {
    foodRateMult: 1.15,
    wallArmor: 0.90,
    fireSpreadChance: 0.048
  },
  ammo: [
    { name: "Iron Bolt",  cd: 24,  speedMult: 1.18, dmg: 26, blastR: 2, fire: false, count: 1, style: "bolt" },
    { name: "Flame Pitch",cd: 70,  speedMult: 1.00, dmg: 20, blastR: 3, fire: true,  count: 1, style: "fire",
      onImpact(api, x, y) { PhysicsEngine.spawnFirePool(api, x, y, 7); }
    },
    { name: "Crush Rock", cd: 102, speedMult: 0.92, dmg: 56, blastR: 5, fire: false, count: 1, style: "boulder" },
    { name: "Axe Storm",  cd: 90,  speedMult: 1.04, dmg: 16, blastR: 2, fire: false, count: 3, style: "axe" }
  ],
  units: [
    { name: "Warrior",   food: 10, men: 1, hp: 74,  speed: 0.48, range: 11,  dmg: 11, gateDmg: 14, cd: 24, rangedType: null },
    { name: "Axe Throw", food: 14, men: 1, hp: 48,  speed: 0.41, range: 195, dmg: 13, gateDmg: 2,  cd: 38, rangedType: "axe" },
    { name: "Huscarl",   food: 18, men: 1, hp: 140, speed: 0.30, range: 10,  dmg: 7,  gateDmg: 10, cd: 28, rangedType: null },
    { name: "Raider",    food: 24, men: 1, hp: 115, speed: 0.68, range: 12,  dmg: 14, gateDmg: 24, cd: 26, rangedType: null },
    { name: "Troll",     food: 38, men: 3, hp: 365, speed: 0.25, range: 17,  dmg: 38, gateDmg: 64, cd: 44, rangedType: null }
  ],
  drawUnit(ctx, u, ux, uy, dir, step, bob, isAttacking, tc) {
    const flash = u.hitFlash > 0;
    const ironDark = "#475569";
    const ironMid = "#94a3b8";
    const ironLight = "#e2e8f0";
    const ironBright = "#f8fafc";
    const goldTrim = "#facc15";
    const furDark = "#451a03";
    const furMid = "#78350f";
    const furLight = "#b45309";
    const skinTone = "#fed7aa";
    const hairGold = "#eab308";
    const hairBright = "#fef08a";

    // =========================================================
    // TYPE 4: HUNCHED V-TAPERED SWAMP TROLL WITH TWO EYES (BOSS)
    // =========================================================
    if (u.type === 4) {
      const scale = u.isRoomGarrison ? 0.72 : 1.06;
      const slamPhase = isAttacking ? (1 - u.swingTimer / (u.swingMax || 18)) : 0;
      const isWindup = isAttacking && slamPhase < 0.42;
      const isSlamImpact = isAttacking && slamPhase >= 0.42;

      const trollDeep  = flash ? "#ffffff" : "#365314";
      const trollBase  = flash ? "#ffffff" : "#4d7c0f";
      const trollMid   = flash ? "#ffffff" : "#65a30d";
      const trollLight = flash ? "#ffffff" : "#84cc16";
      const trollHi    = flash ? "#ffffff" : "#a3e635";

      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(scale * dir, scale);

      ctx.fillStyle = trollDeep;
      ctx.fillRect(-4 + step, -6, 3, 6);
      ctx.fillStyle = trollMid;
      ctx.fillRect(1 - step, -6, 3, 6);
      ctx.fillStyle = trollHi;
      ctx.fillRect(2 - step, -6, 1, 3);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(3 - step, -1, 2, 1);

      ctx.fillStyle = tc.dark;
      ctx.fillRect(-4, -9 + bob, 8, 4);
      ctx.fillStyle = tc.main;
      ctx.fillRect(-3, -9 + bob, 6, 4);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(-4, -9 + bob, 8, 1);

      ctx.fillStyle = trollBase;
      ctx.fillRect(-5, -13 + bob, 10, 4);
      ctx.fillRect(-7, -18 + bob, 15, 5);
      ctx.fillStyle = trollMid;
      ctx.fillRect(-4, -13 + bob, 8, 4);
      ctx.fillRect(-5, -18 + bob, 12, 5);
      ctx.fillStyle = trollLight;
      ctx.fillRect(-2, -17 + bob, 8, 3);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-8, -18 + bob, 3, 4);
      ctx.fillRect(-6, -19 + bob, 4, 1);
      ctx.fillStyle = furDark;
      ctx.fillRect(-3, -17 + bob, 2, 2);
      ctx.fillRect(-1, -15 + bob, 2, 2);
      ctx.fillRect(1, -13 + bob, 2, 2);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(0, -14 + bob, 1, 1);

      ctx.fillStyle = trollDeep;
      ctx.fillRect(-8, -14 + bob, 3, 7);
      ctx.fillStyle = trollBase;
      ctx.fillRect(-8, -8 + bob, 3, 3);

      ctx.fillStyle = trollBase;
      ctx.fillRect(1, -21 + bob, 7, 6);
      ctx.fillStyle = trollLight;
      ctx.fillRect(2, -20 + bob, 6, 5);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, -22 + bob, 7, 2);
      ctx.fillStyle = trollDeep;
      ctx.fillRect(2, -20 + bob, 6, 1);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(2, -19 + bob, 2, 1);
      ctx.fillRect(5, -19 + bob, 2, 1);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(3, -19 + bob, 1, 1);
      ctx.fillRect(6, -19 + bob, 1, 1);
      ctx.fillStyle = trollMid;
      ctx.fillRect(2, -17 + bob, 6, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(3, -18 + bob, 1, 1);
      ctx.fillRect(6, -18 + bob, 1, 1);

      if (isWindup) {
        ctx.fillStyle = trollLight;
        ctx.fillRect(6, -22 + bob, 3, 7);
        ctx.fillStyle = furMid;
        ctx.fillRect(4, -30, 4, 9);
        ctx.fillStyle = furLight;
        ctx.fillRect(3, -32, 6, 5);
        ctx.fillStyle = ironBright;
        ctx.fillRect(2, -31, 1, 1);
        ctx.fillRect(9, -30, 1, 1);
      } else if (isSlamImpact) {
        ctx.fillStyle = trollLight;
        ctx.fillRect(6, -13, 4, 6);
        ctx.fillStyle = furMid;
        ctx.fillRect(7, -7, 11, 4);
        ctx.fillStyle = furLight;
        ctx.fillRect(11, -8, 8, 5);
        ctx.fillStyle = ironBright;
        ctx.fillRect(13, -9, 1, 1);
        ctx.fillRect(17, -9, 1, 1);
        ctx.fillStyle = tc.glow;
        ctx.fillRect(8, -2, 13, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(11, -2, 7, 1);
      } else {
        ctx.fillStyle = trollLight;
        ctx.fillRect(6, -14 + bob, 3, 7);
        ctx.fillStyle = trollHi;
        ctx.fillRect(7, -13 + bob, 1, 3);
        ctx.fillStyle = furDark;
        ctx.fillRect(7, -12 + bob, 2, 6);
        ctx.fillStyle = furMid;
        ctx.fillRect(6, -21 + bob, 4, 9);
        ctx.fillStyle = furLight;
        ctx.fillRect(5, -24 + bob, 6, 6);
        ctx.fillStyle = ironDark;
        ctx.fillRect(5, -22 + bob, 6, 1);
        ctx.fillRect(5, -19 + bob, 6, 1);
        ctx.fillStyle = ironBright;
        ctx.fillRect(4, -23 + bob, 1, 1);
        ctx.fillRect(11, -21 + bob, 1, 1);
        ctx.fillRect(7, -25 + bob, 1, 1);
      }

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 27, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // TYPE 3: EXACT PIXEL-MATCHED RAIDER (Slow Natural Leg Stride!)
    // =========================================================
    if (u.type === 3) {
      const gallop = u.isRoomGarrison ? 0 : Math.round(Math.sin(u.anim * 0.55));

      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(dir, 1);

      // 1. Darker Inner Legs moving smoothly in between!
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-3 - gallop, -3, 2, 2);
      ctx.fillRect(2 + gallop, -3, 2, 2);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(-3 - gallop, -1, 2, 1);
      ctx.fillRect(2 + gallop, -1, 2, 1);

      // 2. Horse Tail (#090d16)
      ctx.fillStyle = "#090d16";
      ctx.fillRect(-7, -7, 2, 4);

      // 3. Low-to-the-Ground Horse Body (#b45309) + Saddle Trim (#d97706)
      ctx.fillStyle = "#b45309";
      ctx.fillRect(-5, -7, 11, 4);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(-4, -7, 2, 1);
      ctx.fillRect(2, -7, 2, 1);

      // 4. Main Outer Legs (#b45309) + Black Hooves (#090d16)
      ctx.fillStyle = "#b45309";
      ctx.fillRect(-4 + gallop, -3, 2, 2);
      ctx.fillRect(3 - gallop, -3, 2, 2);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(-4 + gallop, -1, 2, 1);
      ctx.fillRect(3 - gallop, -1, 2, 1);

      // 5. Horse Neck, Head, Eye & Yellow Nose Tip (#facc15)
      ctx.fillStyle = "#b45309";
      ctx.fillRect(3, -11, 3, 4);
      ctx.fillRect(4, -12, 4, 3);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(4, -12, 2, 1);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(6, -11, 1, 1);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(8, -11, 1, 2);

      // 6. Rider Back Cape (#5b21b6), Tunic (#7c3aed) & Yellow Hem (#facc15)
      ctx.fillStyle = "#5b21b6";
      ctx.fillRect(-5, -12, 2, 4);
      ctx.fillStyle = flash ? "#ffffff" : "#7c3aed";
      ctx.fillRect(-3, -12, 5, 4);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-3, -8, 5, 1);

      // 7. Rider Face (#fed7aa), Beard (#d97706), Grey Helm (#94a3b8) & Front Horn (#f8fafc)
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(-1, -14, 3, 1);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(0, -13, 2, 2);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-2, -16, 4, 2);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(2, -17, 1, 2);

      // 8. Tall Upright Spear (#78350f) with White Steel Tip (#f8fafc)
      if (isAttacking) {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(-2, -10, 11, 1);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(9, -10, 3, 1);
      } else {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(-3, -20, 1, 13);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(-3, -22, 1, 2);
      }

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 23, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // SHARED BOOTS & FUR LEG WRAPS
    // =========================================================
    ctx.fillStyle = furDark;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 4);
    ctx.fillStyle = furMid;
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 4);
    ctx.fillStyle = furLight;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 1);
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 1);

    // =========================================================
    // TYPE 1: DUAL-AXE THROWER (Big Viking Beard + Two Axes in Hand!)
    // =========================================================
    if (u.type === 1) {
      ctx.fillStyle = flash ? "#ffffff" : tc.dark;
      ctx.fillRect(ux - 3, uy - 10 + bob, 6, 6);
      ctx.fillStyle = flash ? "#ffffff" : tc.main;
      ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 10 + bob, 4, 5);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);

      ctx.fillStyle = hairGold;
      ctx.fillRect(ux - 3, uy - 15 + bob, 6, 4);
      ctx.fillStyle = hairBright;
      ctx.fillRect(dir > 0 ? ux - 2 : ux - 3, uy - 15 + bob, 5, 2);
      ctx.fillStyle = skinTone;
      ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 13 + bob, 3, 2);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(dir > 0 ? ux + 2 : ux - 2, uy - 13 + bob, 1, 1);
      ctx.fillStyle = furMid;
      ctx.fillRect(ux - 3, uy - 14 + bob, 6, 1);

      // Long Flowing Viking Beard hanging down over chest!
      ctx.fillStyle = hairGold;
      ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 11 + bob, 4, 5);
      ctx.fillStyle = hairBright;
      ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 11 + bob, 2, 4);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(dir > 0 ? ux : ux - 1, uy - 7 + bob, 1, 1);

      // Back Hand holding Second Reserve Axe
      const backArmX = dir > 0 ? ux - 5 : ux + 3;
      ctx.fillStyle = skinTone;
      ctx.fillRect(backArmX, uy - 10 + bob, 2, 2);
      const backAxeX = dir > 0 ? ux - 5 : ux + 4;
      const backAxeY = uy - 14 + bob;
      ctx.fillStyle = furLight;
      ctx.fillRect(backAxeX, backAxeY + 1, 1, 5);
      ctx.fillStyle = ironMid;
      ctx.fillRect(dir > 0 ? backAxeX - 2 : backAxeX, backAxeY, 3, 3);
      ctx.fillStyle = ironBright;
      ctx.fillRect(dir > 0 ? backAxeX - 2 : backAxeX + 2, backAxeY, 1, 3);

      // Front Throwing Hand + Primary Throwing Axe (Disappears when thrown & reloads!)
      const hasFrontAxe = u.isRoomGarrison || (u.cd || 0) <= 15;
      const throwShift = isAttacking ? dir * 3 : 0;
      const frontArmX = (dir > 0 ? ux + 3 : ux - 5) + Math.round(throwShift * 0.5);
      ctx.fillStyle = skinTone;
      ctx.fillRect(frontArmX, uy - 11 + bob, 2, 3);

      if (hasFrontAxe) {
        const ax = (dir > 0 ? ux + 4 : ux - 5) + throwShift;
        const ay = uy - 15 + bob;
        ctx.fillStyle = furLight;
        ctx.fillRect(ax, ay + 1, 1, 5);
        ctx.fillStyle = ironLight;
        ctx.fillRect(dir > 0 ? ax : ax - 2, ay, 3, 3);
        ctx.fillStyle = ironBright;
        ctx.fillRect(dir > 0 ? ax + 2 : ax - 2, ay, 1, 3);
      }

      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 19, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // TYPE 0: VIKING WARRIOR & TYPE 2: HUSCARL (Full Viking Beards!)
    // =========================================================
    ctx.fillStyle = furDark;
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 10 + bob, 1, 7);
    ctx.fillStyle = furMid;
    ctx.fillRect(dir > 0 ? ux - 5 : ux + 4, uy - 9 + bob, 1, 5);

    ctx.fillStyle = flash ? "#ffffff" : tc.dark;
    ctx.fillRect(ux - 3, uy - 10 + bob, 6, 6);
    ctx.fillStyle = flash ? "#ffffff" : tc.main;
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 10 + bob, 4, 5);
    ctx.fillStyle = ironMid;
    ctx.fillRect(dir > 0 ? ux - 3 : ux + 1, uy - 10 + bob, 2, 2);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);

    // Full Braided Golden Viking Beard + Spectacle Iron Helm + Clean Horns
    ctx.fillStyle = hairGold;
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 12 + bob, 4, 5);
    ctx.fillStyle = hairBright;
    ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 11 + bob, 2, 4);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(dir > 0 ? ux : ux - 1, uy - 8 + bob, 1, 1);

    ctx.fillStyle = ironMid;
    ctx.fillRect(ux - 3, uy - 15 + bob, 6, 3);
    ctx.fillStyle = ironBright;
    ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 15 + bob, 3, 1);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 13 + bob, 4, 1);
    ctx.fillStyle = ironBright;
    ctx.fillRect(ux - 4, uy - 17 + bob, 1, 3);
    ctx.fillRect(ux + 3, uy - 17 + bob, 1, 3);

    if (u.type === 2) {
      // HUSCARL: Heavy Iron-Rimmed Rune Shield Wall + Bash Shockwave
      const bashShift = isAttacking ? dir * 2 : 0;
      const shX = (dir > 0 ? ux + 1 : ux - 7) + bashShift;
      const shY = uy - 12 + bob;
      ctx.fillStyle = ironBright;
      ctx.fillRect(shX + 1, shY, 4, 11);
      ctx.fillRect(shX, shY + 1, 6, 9);
      ctx.fillStyle = tc.dark;
      ctx.fillRect(shX + 1, shY + 1, 4, 9);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(shX + 2, shY + 1, 2, 9);
      ctx.fillRect(shX + 1, shY + 5, 4, 1);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(shX + 2, shY + 5, 2, 1);
      if (isAttacking) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dir > 0 ? shX + 6 : shX - 1, shY + 2, 1, 7);
      }
    } else {
      // WARRIOR: Cleanly Separated Broadsword + Round Norse Shield
      if (isAttacking) {
        const sx = dir > 0 ? ux + 4 : ux - 13;
        ctx.fillStyle = ironBright;
        ctx.fillRect(sx, uy - 9 + bob, 9, 2);
        ctx.fillStyle = ironDark;
        ctx.fillRect(sx + 1, uy - 8 + bob, 6, 1);
        ctx.fillStyle = goldTrim;
        ctx.fillRect(dir > 0 ? ux + 3 : ux - 4, uy - 10 + bob, 1, 4);
        ctx.fillStyle = tc.glow;
        ctx.fillRect(dir > 0 ? sx + 8 : sx - 1, uy - 13 + bob, 2, 8);
      } else {
        const sx = dir > 0 ? ux + 4 : ux - 6;
        ctx.fillStyle = ironBright;
        ctx.fillRect(sx, uy - 17 + bob, 2, 8);
        ctx.fillStyle = ironDark;
        ctx.fillRect(dir > 0 ? sx + 1 : sx, uy - 16 + bob, 1, 6);
        ctx.fillStyle = goldTrim;
        ctx.fillRect(sx - 1, uy - 9 + bob, 4, 1);
      }

      // Round Norse Shield with Gold Boss
      const shX = dir > 0 ? ux - 5 : ux;
      const shY = uy - 11 + bob;
      ctx.fillStyle = ironBright;
      ctx.fillRect(shX + 1, shY, 3, 6);
      ctx.fillRect(shX, shY + 1, 5, 4);
      ctx.fillStyle = tc.main;
      ctx.fillRect(shX + 1, shY + 1, 3, 4);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(shX + 2, shY + 2, 1, 2);
    }

    if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 21, u.hp, u.maxHp, tc.glow);
  }
});