registerClan({
  id: "greeks",
  name: "Spartan Greeks",
  winTitle: () => "SPARTAN GREEKS WIN!",
  roofRgb: (side, v) => [195 + v, 108 + Math.floor(v * 0.5), 18],
  colors: side => ({
    main: "#c2410c",
    dark: "#9a3412",
    glow: "#fbbf24",
    light: "#fef08a",
    label: side === 0 ? "P1 SPARTA" : "P2 SPARTA",
    ammoLbl: "Spartan Ammo:",
    troopLbl: "Spartan Troops:",
    badgeClass: "greek-badge",
    panelClass: "greek-panel",
    hudClass: "greek-hud",
    selClass: "greek-sel"
  }),
  bonus: {
    foodRateMult: 1.0,
    wallArmor: 1.30,
    fireSpreadChance: 0.032
  },
  ammo: [
    { name: "Spear",        cd: 26,  speedMult: 1.18, dmg: 27, blastR: 2, fire: false, count: 1, style: "javelin" },
    { name: "Greek Fire",   cd: 72,  speedMult: 1.02, dmg: 18, blastR: 3, fire: true,  count: 1, style: "fire",
      onImpact(api, x, y) { PhysicsEngine.spawnFirePool(api, x, y, 6); }
    },
    { name: "Marble Rock",  cd: 105, speedMult: 0.90, dmg: 55, blastR: 5, fire: false, count: 1, style: "boulder" },
    { name: "Javelin Rain", cd: 94,  speedMult: 1.06, dmg: 15, blastR: 2, fire: false, count: 3, style: "javelin" }
  ],
  units: [
    { name: "Hoplite", food: 10, men: 1, hp: 78,  speed: 0.43, range: 12,  dmg: 11, gateDmg: 13, cd: 25, rangedType: null },
    { name: "Javelin", food: 14, men: 1, hp: 46,  speed: 0.39, range: 215, dmg: 12, gateDmg: 2,  cd: 40, rangedType: "javelin" },
    { name: "Phalanx", food: 18, men: 1, hp: 145, speed: 0.28, range: 11,  dmg: 7,  gateDmg: 10, cd: 28, rangedType: null },
    { name: "Chariot", food: 25, men: 1, hp: 130, speed: 0.64, range: 13,  dmg: 14, gateDmg: 30, cd: 28, rangedType: null },
    { name: "Cyclops", food: 38, men: 3, hp: 385, speed: 0.21, range: 18,  dmg: 34, gateDmg: 60, cd: 48, rangedType: null }
  ],
  drawUnit(ctx, u, ux, uy, dir, step, bob, isAttacking, tc) {
    const flash = u.hitFlash > 0;
    const bronzeDark = "#78350f";
    const bronzeMid = "#b45309";
    const bronzeBright = "#f59e0b";
    const bronzeGleam = "#fef08a";
    const woodDark = "#451a03";
    const woodMid = "#78350f";
    const woodLight = "#b45309";
    const spartaRed = "#b91c1c";
    const spartaCrimson = "#ef4444";
    const skinTone = "#fed7aa";

    // =========================================================
    // TYPE 4: SKIN-TONED GIANT CYCLOPS WITH HUGE SINGLE EYE
    // =========================================================
    if (u.type === 4) {
      const scale = u.isRoomGarrison ? 0.72 : 1.06;
      const slamPhase = isAttacking ? (1 - u.swingTimer / (u.swingMax || 18)) : 0;
      const isWindup = isAttacking && slamPhase < 0.42;
      const isSlamImpact = isAttacking && slamPhase >= 0.42;

      const skinDeep   = flash ? "#ffffff" : "#c2410c";
      const skinBase   = flash ? "#ffffff" : "#ea580c";
      const skinMid    = flash ? "#ffffff" : "#fb923c";
      const skinLight  = flash ? "#ffffff" : "#fdba74";
      const skinBright = flash ? "#ffffff" : "#fed7aa";

      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(scale * dir, scale);

      ctx.fillStyle = skinDeep;
      ctx.fillRect(-5 + step, -7, 4, 7);
      ctx.fillStyle = skinMid;
      ctx.fillRect(1 - step, -7, 4, 7);
      ctx.fillStyle = skinBright;
      ctx.fillRect(2 - step, -7, 2, 3);
      ctx.fillStyle = woodDark;
      ctx.fillRect(-5 + step, -2, 4, 2);
      ctx.fillRect(1 - step, -2, 4, 2);

      ctx.fillStyle = woodMid;
      ctx.fillRect(-6, -10 + bob, 12, 4);
      ctx.fillStyle = woodDark;
      ctx.fillRect(-3, -9 + bob, 2, 3);
      ctx.fillRect(2, -9 + bob, 2, 3);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(-6, -10 + bob, 12, 1);

      ctx.fillStyle = skinBase;
      ctx.fillRect(-6, -18 + bob, 12, 8);
      ctx.fillStyle = skinMid;
      ctx.fillRect(-4, -18 + bob, 10, 7);
      ctx.fillStyle = skinLight;
      ctx.fillRect(-2, -17 + bob, 7, 4);
      ctx.fillStyle = skinBright;
      ctx.fillRect(1, -17 + bob, 4, 2);
      ctx.fillStyle = skinDeep;
      ctx.fillRect(-1, -14 + bob, 6, 1);
      ctx.fillRect(2, -13 + bob, 1, 2);

      ctx.fillStyle = skinDeep;
      ctx.fillRect(-8, -17 + bob, 3, 7);
      ctx.fillStyle = skinBase;
      ctx.fillRect(-8, -11 + bob, 3, 3);

      ctx.fillStyle = skinBase;
      ctx.fillRect(-4, -26 + bob, 9, 8);
      ctx.fillStyle = skinMid;
      ctx.fillRect(-3, -26 + bob, 8, 7);
      ctx.fillStyle = skinLight;
      ctx.fillRect(-1, -25 + bob, 6, 6);
      ctx.fillStyle = "#27272a";
      ctx.fillRect(-4, -27 + bob, 5, 1);
      ctx.fillRect(-5, -26 + bob, 2, 3);
      ctx.fillStyle = skinDeep;
      ctx.fillRect(0, -25 + bob, 5, 1);

      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, -24 + bob, 5, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, -24 + bob, 5, 4);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(2, -23 + bob, 3, 3);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(3, -23 + bob, 2, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(2, -23 + bob, 1, 1);

      if (isWindup) {
        ctx.fillStyle = skinLight;
        ctx.fillRect(4, -24 + bob, 3, 7);
        ctx.fillStyle = woodMid;
        ctx.fillRect(2, -32, 4, 9);
        ctx.fillStyle = woodLight;
        ctx.fillRect(1, -34, 6, 5);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(0, -33, 1, 1);
        ctx.fillRect(7, -32, 1, 1);
      } else if (isSlamImpact) {
        ctx.fillStyle = skinLight;
        ctx.fillRect(4, -14, 4, 6);
        ctx.fillStyle = woodMid;
        ctx.fillRect(5, -7, 11, 4);
        ctx.fillStyle = woodLight;
        ctx.fillRect(9, -8, 8, 5);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(11, -9, 1, 1);
        ctx.fillRect(15, -9, 1, 1);
        ctx.fillStyle = bronzeGleam;
        ctx.fillRect(6, -2, 13, 2);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(16, -6, 2, 2);
      } else {
        ctx.fillStyle = skinLight;
        ctx.fillRect(4, -16 + bob, 3, 7);
        ctx.fillStyle = skinBright;
        ctx.fillRect(5, -15 + bob, 1, 3);
        ctx.fillStyle = woodDark;
        ctx.fillRect(5, -14 + bob, 2, 6);
        ctx.fillStyle = woodMid;
        ctx.fillRect(4, -23 + bob, 4, 9);
        ctx.fillStyle = woodLight;
        ctx.fillRect(3, -26 + bob, 6, 6);
        ctx.fillStyle = "#475569";
        ctx.fillRect(3, -24 + bob, 6, 1);
        ctx.fillRect(3, -21 + bob, 6, 1);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(2, -25 + bob, 1, 1);
        ctx.fillRect(9, -23 + bob, 1, 1);
        ctx.fillRect(5, -27 + bob, 1, 1);
      }

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 30, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // TYPE 3: WAR CHARIOT (Natural 4-Phase Horse Gallop + Mini-Hoplite)
    // =========================================================
    if (u.type === 3) {
      const scale = u.isRoomGarrison ? 0.66 : 1.0;
      const gallopPhase = u.isRoomGarrison ? 0 : Math.floor(u.anim * 1.4) % 4;
      const wheelPhase = u.isRoomGarrison ? 0 : Math.floor(u.anim * 2.5) % 4;
      const trampleShift = isAttacking ? 3 : 0;
      const bodyLift = (gallopPhase === 0 || gallopPhase === 2) ? -1 : 0;

      ctx.save();
      ctx.translate(ux + trampleShift * dir, uy);
      ctx.scale(scale * dir, scale);

      // 1. Warhorse Body, Neck & Head
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-1, -10 + bodyLift, 2, 4);
      ctx.fillRect(-2, -7 + bodyLift, 1, 2);

      ctx.fillStyle = flash ? "#ffffff" : "#78350f";
      ctx.fillRect(0, -10 + bodyLift, 10, 4);
      ctx.fillStyle = flash ? "#ffffff" : "#92400e";
      ctx.fillRect(1, -10 + bodyLift, 8, 2);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(7, -10 + bodyLift, 3, 3);

      // Crimson & Gold Spartan Saddle Blanket
      ctx.fillStyle = spartaRed;
      ctx.fillRect(3, -10 + bodyLift, 4, 3);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(3, -7 + bodyLift, 4, 1);

      // Natural 4-Phase Horse Gallop Legs
      if (gallopPhase === 0) {
        ctx.fillStyle = "#451a03";
        ctx.fillRect(1, -6, 2, 3);
        ctx.fillRect(0, -3, 2, 3);
        ctx.fillRect(7, -6, 2, 3);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(8, -6, 2, 3);
        ctx.fillRect(9, -3, 2, 3);
        ctx.fillStyle = "#090d16";
        ctx.fillRect(0, -1, 2, 1);
        ctx.fillRect(9, -1, 2, 1);
      } else if (gallopPhase === 1) {
        ctx.fillStyle = "#451a03";
        ctx.fillRect(1, -6, 2, 6);
        ctx.fillRect(7, -6, 2, 6);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(2, -6, 2, 6);
        ctx.fillRect(8, -6, 2, 6);
        ctx.fillStyle = "#090d16";
        ctx.fillRect(1, -1, 3, 1);
        ctx.fillRect(7, -1, 3, 1);
      } else if (gallopPhase === 2) {
        ctx.fillStyle = "#451a03";
        ctx.fillRect(2, -6, 2, 3);
        ctx.fillRect(6, -6, 2, 3);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(3, -6, 2, 4);
        ctx.fillRect(7, -6, 2, 4);
        ctx.fillStyle = "#090d16";
        ctx.fillRect(3, -2, 2, 1);
        ctx.fillRect(7, -2, 2, 1);
      } else {
        ctx.fillStyle = "#451a03";
        ctx.fillRect(0, -6, 2, 6);
        ctx.fillRect(8, -6, 2, 6);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(1, -6, 2, 5);
        ctx.fillRect(7, -6, 2, 6);
        ctx.fillStyle = "#090d16";
        ctx.fillRect(0, -1, 2, 1);
        ctx.fillRect(7, -1, 3, 1);
      }

      // Arched Neck, Flowing Dark Mane & Horse Head
      ctx.fillStyle = "#92400e";
      ctx.fillRect(7, -14 + bodyLift, 3, 5);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(8, -14 + bodyLift, 2, 4);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(6, -15 + bodyLift, 2, 5);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(8, -16 + bodyLift, 4, 3);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(11, -15 + bodyLift, 2, 2);
      ctx.fillStyle = "#451a03";
      ctx.fillRect(8, -17 + bodyLift, 1, 1);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(10, -15 + bodyLift, 1, 1);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(11, -15 + bodyLift, 1, 2);
      ctx.fillRect(-4, -11 + bodyLift, 14, 1);
      ctx.fillStyle = bronzeMid;
      ctx.fillRect(-3, -7 + bodyLift, 11, 1);

      // 2. Full Mini Spartan Hoplite Charioteer (T-Visor Helm, Spear & Shield)
      ctx.fillStyle = spartaCrimson;
      ctx.fillRect(-9, -13, 1, 4);
      ctx.fillStyle = bronzeBright;
      ctx.fillRect(-8, -13, 4, 4);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(-7, -12, 2, 1);
      ctx.fillStyle = bronzeBright;
      ctx.fillRect(-8, -17, 4, 4);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(-7, -17, 3, 1);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(-7, -15, 3, 1);
      ctx.fillRect(-6, -14, 1, 1);
      ctx.fillStyle = spartaCrimson;
      ctx.fillRect(-8, -19, 4, 2);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(-9, -18, 1, 2);

      // Mini Dory Thrusting Spear
      const spearShift = isAttacking ? 3 : 0;
      ctx.fillStyle = woodLight;
      ctx.fillRect(-6 + spearShift, -12, 9, 1);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(3 + spearShift, -12, 2, 1);

      // 3. Bronze Chariot Cab + Mini Round Aspis Shield + Spoked Wheel
      ctx.fillStyle = flash ? "#ffffff" : bronzeDark;
      ctx.fillRect(-9, -9, 7, 6);
      ctx.fillStyle = flash ? "#ffffff" : bronzeBright;
      ctx.fillRect(-8, -9, 6, 5);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(-8, -9, 6, 1);

      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(-7, -10, 4, 4);
      ctx.fillRect(-8, -9, 6, 2);
      ctx.fillStyle = spartaRed;
      ctx.fillRect(-7, -9, 4, 2);

      ctx.fillStyle = bronzeDark;
      ctx.fillRect(-8, -6, 6, 6);
      ctx.fillStyle = bronzeBright;
      ctx.fillRect(-7, -5, 4, 4);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-6, -4, 2, 2);
      ctx.fillStyle = bronzeGleam;
      if (wheelPhase % 2 === 0) {
        ctx.fillRect(-6, -5, 1, 4);
        ctx.fillRect(-7, -4, 4, 1);
      } else {
        ctx.fillRect(-7, -5, 1, 1);
        ctx.fillRect(-4, -2, 1, 1);
        ctx.fillRect(-4, -5, 1, 1);
        ctx.fillRect(-7, -2, 1, 1);
      }

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 21, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // SHARED LEGS & BRONZE SHIN GREAVES
    // =========================================================
    ctx.fillStyle = bronzeDark;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 4);
    ctx.fillStyle = bronzeBright;
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 4);
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(ux + 1 - step, uy - 4, 1, 2);

    // =========================================================
    // TYPE 1: PELTAST JAVELIN THROWER (Bronze-Tipped Reloading Javelin)
    // =========================================================
    if (u.type === 1) {
      ctx.fillStyle = "#7f1d1d";
      ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 10 + bob, 1, 6);
      ctx.fillStyle = spartaCrimson;
      ctx.fillRect(dir > 0 ? ux - 5 : ux + 4, uy - 9 + bob, 1, 4);

      ctx.fillStyle = flash ? "#ffffff" : spartaRed;
      ctx.fillRect(ux - 3, uy - 10 + bob, 6, 6);
      ctx.fillStyle = skinTone;
      ctx.fillRect(dir > 0 ? ux + 1 : ux - 3, uy - 10 + bob, 2, 3);
      ctx.fillStyle = bronzeBright;
      ctx.fillRect(dir > 0 ? ux - 1 : ux, uy - 10 + bob, 1, 5);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);

      ctx.fillStyle = skinTone;
      ctx.fillRect(ux - 2, uy - 13 + bob, 4, 3);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(dir > 0 ? ux + 1 : ux - 2, uy - 12 + bob, 1, 1);
      ctx.fillStyle = bronzeMid;
      ctx.fillRect(ux - 3, uy - 15 + bob, 6, 2);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(dir > 0 ? ux - 1 : ux - 2, uy - 15 + bob, 3, 1);
      ctx.fillStyle = spartaCrimson;
      ctx.fillRect(dir > 0 ? ux - 4 : ux + 2, uy - 16 + bob, 2, 2);

      const peltX = dir > 0 ? ux - 5 : ux + 1;
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(peltX, uy - 10 + bob, 4, 4);
      ctx.fillStyle = spartaRed;
      ctx.fillRect(peltX + 1, uy - 9 + bob, 2, 2);

      const hasJavelin = u.isRoomGarrison || (u.cd || 0) <= 16;
      const throwShift = isAttacking ? dir * 4 : 0;
      const armX = (dir > 0 ? ux + 1 : ux - 3) + Math.round(throwShift * 0.5);
      ctx.fillStyle = skinTone;
      ctx.fillRect(armX, uy - 11 + bob, 2, 2);

      if (hasJavelin) {
        const jx = (dir > 0 ? ux - 3 : ux - 8) + throwShift;
        const jy = uy - 11 + bob;
        ctx.fillStyle = woodLight;
        ctx.fillRect(jx, jy, 6, 1);
        ctx.fillRect(dir > 0 ? jx + 5 : jx - 4, jy - 1, 5, 1);
        ctx.fillStyle = bronzeBright;
        ctx.fillRect(dir > 0 ? jx + 10 : jx - 7, jy - 1, 3, 1);
        ctx.fillStyle = bronzeGleam;
        ctx.fillRect(dir > 0 ? jx + 12 : jx - 7, jy - 1, 1, 1);
      }

      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 19, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // TYPE 0: ROYAL SPARTAN HOPLITE & TYPE 2: PHALANX WALL
    // =========================================================
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 10 + bob, 1, 7);
    ctx.fillStyle = spartaCrimson;
    ctx.fillRect(dir > 0 ? ux - 5 : ux + 4, uy - 9 + bob, 1, 6);

    ctx.fillStyle = flash ? "#ffffff" : bronzeMid;
    ctx.fillRect(ux - 3, uy - 10 + bob, 6, 5);
    ctx.fillStyle = flash ? "#ffffff" : bronzeBright;
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 10 + bob, 4, 4);
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 9 + bob, 2, 1);
    ctx.fillStyle = spartaRed;
    ctx.fillRect(ux - 3, uy - 5 + bob, 6, 2);
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(ux - 3, uy - 6 + bob, 6, 1);

    ctx.fillStyle = bronzeMid;
    ctx.fillRect(ux - 3, uy - 15 + bob, 6, 5);
    ctx.fillStyle = bronzeBright;
    ctx.fillRect(dir > 0 ? ux - 2 : ux - 3, uy - 15 + bob, 5, 4);
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(dir > 0 ? ux : ux - 3, uy - 15 + bob, 3, 1);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 13 + bob, 4, 1);
    ctx.fillRect(dir > 0 ? ux + 1 : ux - 2, uy - 12 + bob, 1, 2);

    ctx.fillStyle = spartaRed;
    ctx.fillRect(ux - 3, uy - 17 + bob, 6, 2);
    ctx.fillStyle = spartaCrimson;
    ctx.fillRect(ux - 2, uy - 18 + bob, 4, 1);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 16 + bob, 1, 3);

    if (u.type === 2) {
      const bashShift = isAttacking ? dir * 2 : 0;
      const shX = (dir > 0 ? ux + 1 : ux - 7) + bashShift;
      const shY = uy - 12 + bob;
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(shX + 1, shY, 4, 11);
      ctx.fillRect(shX, shY + 1, 6, 9);
      ctx.fillStyle = spartaRed;
      ctx.fillRect(shX + 1, shY + 1, 4, 9);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(shX + 2, shY + 3, 2, 1);
      ctx.fillRect(shX + 2, shY + 4, 1, 2);
      ctx.fillRect(shX + 3, shY + 4, 1, 2);
      ctx.fillRect(shX + 1, shY + 6, 1, 2);
      ctx.fillRect(shX + 4, shY + 6, 1, 2);
      if (isAttacking) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dir > 0 ? shX + 6 : shX - 1, shY + 2, 1, 7);
      }
    } else {
      const sx = isAttacking ? (dir > 0 ? ux + 4 : ux - 15) : (dir > 0 ? ux + 1 : ux - 12);
      ctx.fillStyle = woodLight;
      ctx.fillRect(sx, uy - 8 + bob, 11, 1);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(dir > 0 ? sx + 11 : sx - 3, uy - 8 + bob, 3, 1);
      if (isAttacking) {
        ctx.fillStyle = bronzeGleam;
        ctx.fillRect(dir > 0 ? sx + 13 : sx - 4, uy - 9 + bob, 2, 3);
      }

      const shX = dir > 0 ? ux - 5 : ux - 4;
      const shY = uy - 10 + bob;
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(shX + 2, shY, 5, 8);
      ctx.fillRect(shX + 1, shY + 1, 7, 6);
      ctx.fillRect(shX, shY + 2, 9, 4);
      ctx.fillStyle = spartaRed;
      ctx.fillRect(shX + 2, shY + 1, 5, 6);
      ctx.fillRect(shX + 1, shY + 2, 7, 4);
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(shX + 4, shY + 2, 1, 1);
      ctx.fillRect(shX + 3, shY + 3, 1, 2);
      ctx.fillRect(shX + 5, shY + 3, 1, 2);
      ctx.fillRect(shX + 2, shY + 5, 1, 2);
      ctx.fillRect(shX + 6, shY + 5, 1, 2);
    }

    if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 21, u.hp, u.maxHp, tc.glow);
  }
});