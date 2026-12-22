registerClan({
  id: "knights",
  name: "Classic Knights",
  winTitle: side => (side === 0 ? "BLUE KINGDOM WINS!" : "RED EMPIRE WINS!"),
  roofRgb: (side, v) => (side === 0 ? [29, 85 + v, 220] : [195 + v, 32, 32]),
  colors: side => (side === 0
    ? { main: "#2563eb", dark: "#1d4ed8", glow: "#38bdf8", light: "#bae6fd", label: "P1 BLUE", ammoLbl: "BLUE Ammo:", troopLbl: "BLUE Troops:", badgeClass: "blue-badge", panelClass: "blue-panel", hudClass: "", selClass: "" }
    : { main: "#dc2626", dark: "#991b1b", glow: "#f87171", light: "#fecaca", label: "P2 RED",  ammoLbl: "RED Ammo:",  troopLbl: "RED Troops:",  badgeClass: "red-badge",  panelClass: "red-panel",  hudClass: "", selClass: "" }
  ),
  bonus: {
    foodRateMult: 1.0,
    wallArmor: 1.25,
    fireSpreadChance: 0.032
  },
  ammo: [
    { name: "Bolt",       cd: 24,  speedMult: 1.16, dmg: 24, blastR: 2, fire: false, count: 1, style: "bolt" },
    { name: "Fire Arrow", cd: 68,  speedMult: 1.03, dmg: 22, blastR: 3, fire: true,  count: 1, style: "fire" },
    { name: "Boulder",    cd: 105, speedMult: 0.90, dmg: 54, blastR: 5, fire: false, count: 1, style: "boulder" },
    { name: "Volley",     cd: 92,  speedMult: 1.03, dmg: 14, blastR: 2, fire: false, count: 3, style: "bolt" }
  ],
  units: [
    { name: "Knight", food: 10, men: 1, hp: 72,  speed: 0.45, range: 11,  dmg: 10, gateDmg: 13,  cd: 25, rangedType: null },
    { name: "Archer", food: 14, men: 1, hp: 44,  speed: 0.36, range: 245, dmg: 11, gateDmg: 1,   cd: 42, rangedType: "arrow" },
    { name: "Shield", food: 18, men: 1, hp: 135, speed: 0.29, range: 10,  dmg: 6,  gateDmg: 9,   cd: 28, rangedType: null },
    { name: "Ram",    food: 24, men: 1, hp: 220, speed: 0.27, range: 12,  dmg: 6,  gateDmg: 160, cd: 44, rangedType: null },
    { name: "Golem",  food: 38, men: 3, hp: 390, speed: 0.20, range: 17,  dmg: 34, gateDmg: 62,  cd: 52, rangedType: null }
  ],
  drawUnit(ctx, u, ux, uy, dir, step, bob, isAttacking, tc) {
    const flash = u.hitFlash > 0;
    const steelDeep = "#334155";
    const steelDark = "#475569";
    const steelMid = "#94a3b8";
    const steelLight = "#e2e8f0";
    const steelBright = "#f8fafc";
    const goldTrim = "#facc15";
    const goldDark = "#ca8a04";
    const woodDark = "#451a03";
    const woodMid = "#78350f";
    const woodLight = "#b45309";

    // =========================================================
    // TYPE 4: CRAGGY V-TAPERED STONE COLOSSUS GOLEM
    // =========================================================
    if (u.type === 4) {
      const scale = u.isRoomGarrison ? 0.72 : 1.06;
      const slamPhase = isAttacking ? (1 - u.swingTimer / (u.swingMax || 18)) : 0;
      const isWindup = isAttacking && slamPhase < 0.42;
      const isSlamImpact = isAttacking && slamPhase >= 0.42;
      const floatOff = u.isRoomGarrison ? 0 : Math.round(Math.sin(u.anim * 1.4));

      const rockOutline = "#0f172a";
      const rockShadow  = flash ? "#ffffff" : "#334155";
      const rockBase    = flash ? "#ffffff" : "#475569";
      const rockMid     = flash ? "#ffffff" : "#64748b";
      const rockHi      = flash ? "#ffffff" : "#94a3b8";
      const rockTop     = flash ? "#ffffff" : "#cbd5e1";

      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(scale * dir, scale); // Always faces +X in local coords!

      // 1. Thick Tapered Stone Pillar Legs with Stepped Foot Claws & Knee Slabs
      // Back Leg
      ctx.fillStyle = rockOutline;
      ctx.fillRect(-6 + step, -8, 5, 8);
      ctx.fillStyle = rockShadow;
      ctx.fillRect(-5 + step, -7, 4, 7);
      ctx.fillStyle = rockBase;
      ctx.fillRect(-5 + step, -7, 3, 3); // Thigh plate
      ctx.fillStyle = tc.glow;
      ctx.fillRect(-4 + step, -4, 1, 1); // Knee rune spark

      // Front Leg
      ctx.fillStyle = rockOutline;
      ctx.fillRect(0 - step, -8, 6, 8);
      ctx.fillStyle = rockBase;
      ctx.fillRect(1 - step, -7, 4, 7);
      ctx.fillStyle = rockMid;
      ctx.fillRect(2 - step, -7, 3, 3); // Thigh armor
      ctx.fillStyle = rockHi;
      ctx.fillRect(2 - step, -6, 2, 1); // Thigh highlight
      ctx.fillStyle = rockTop;
      ctx.fillRect(3 - step, -3, 2, 2); // Chiseled shin guard

      // 2. Back Craggy Arm & Stone Fist
      const backArmY = isWindup ? -25 : isSlamImpact ? -8 : -17 + bob;
      ctx.fillStyle = rockOutline;
      ctx.fillRect(-9, backArmY, 4, 8);
      ctx.fillStyle = rockShadow;
      ctx.fillRect(-8, backArmY + 1, 3, 6);
      ctx.fillStyle = rockBase;
      ctx.fillRect(-9, backArmY + 6, 4, 5);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(-7, backArmY + 3, 1, 2);

      // 3. V-Tapered Chiseled Granite Torso (Narrow Waist -> Broad Massive Chest)
      // Narrow Stone Pelvis / Waist Belt
      ctx.fillStyle = rockOutline;
      ctx.fillRect(-5, -11 + bob, 10, 4);
      ctx.fillStyle = rockShadow;
      ctx.fillRect(-4, -10 + bob, 8, 3);
      ctx.fillStyle = rockMid;
      ctx.fillRect(-1, -10 + bob, 4, 2); // Center belt buckle stone

      // Wide Sculpted Upper Chest Slabs
      ctx.fillStyle = rockOutline;
      ctx.fillRect(-7, -19 + bob, 14, 9);
      ctx.fillStyle = rockBase;
      ctx.fillRect(-6, -18 + bob, 12, 7);
      // Left & Right Pectoral Stone Plates separated by dark crevice
      ctx.fillStyle = rockMid;
      ctx.fillRect(-5, -18 + bob, 5, 5);
      ctx.fillRect(1, -18 + bob, 6, 6);
      ctx.fillStyle = rockHi;
      ctx.fillRect(-4, -18 + bob, 3, 2);
      ctx.fillRect(2, -18 + bob, 4, 2);
      ctx.fillStyle = rockTop;
      ctx.fillRect(3, -18 + bob, 3, 1); // Top pectoral bevel

      // Glowing Arcane Rune Diamond Core + Vein Circuitry
      ctx.fillStyle = rockOutline;
      ctx.fillRect(0, -16 + bob, 5, 5);
      ctx.fillStyle = tc.main;
      ctx.fillRect(1, -15 + bob, 3, 3);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(2, -16 + bob, 1, 5); // Vertical diamond point
      ctx.fillRect(0, -14 + bob, 5, 1); // Horizontal diamond point
      ctx.fillRect(-4, -15 + bob, 4, 1); // Chest rune vein left
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(2, -14 + bob, 1, 1); // White-hot core spark

      // 4. Jagged Jutting Boulder Shoulder Pauldrons + Floating Runestone Crystal
      // Back Shoulder Boulder
      ctx.fillStyle = rockOutline;
      ctx.fillRect(-10, -20 + bob, 5, 6);
      ctx.fillStyle = rockBase;
      ctx.fillRect(-9, -19 + bob, 4, 5);
      ctx.fillStyle = rockHi;
      ctx.fillRect(-8, -19 + bob, 2, 2);

      // Front Massive Jutting Boulder Shoulder
      ctx.fillStyle = rockOutline;
      ctx.fillRect(4, -21 + bob, 6, 7);
      ctx.fillStyle = rockMid;
      ctx.fillRect(5, -20 + bob, 5, 5);
      ctx.fillStyle = rockHi;
      ctx.fillRect(5, -20 + bob, 4, 2);
      ctx.fillStyle = rockTop;
      ctx.fillRect(6, -20 + bob, 3, 1);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(7, -17 + bob, 2, 1); // Shoulder rune

      // Floating Orbiting Runestone Shard above back shoulder
      ctx.fillStyle = rockOutline;
      ctx.fillRect(-9, -25 + floatOff, 3, 4);
      ctx.fillStyle = rockHi;
      ctx.fillRect(-8, -24 + floatOff, 2, 2);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(-8, -24 + floatOff, 1, 1);

      // 5. Recessed Monolith Head with Heavy Overhanging Brow & Glowing Visor Slit
      ctx.fillStyle = rockOutline;
      ctx.fillRect(-4, -24 + bob, 8, 6);
      ctx.fillStyle = rockBase;
      ctx.fillRect(-3, -23 + bob, 6, 5);
      ctx.fillStyle = rockMid;
      ctx.fillRect(-1, -23 + bob, 4, 4);
      // Heavy Jutting Stone Brow + Jagged Crown Spikes
      ctx.fillStyle = rockHi;
      ctx.fillRect(-2, -24 + bob, 6, 2);
      ctx.fillStyle = rockTop;
      ctx.fillRect(-3, -25 + bob, 2, 1);
      ctx.fillRect(1, -25 + bob, 2, 1);
      // Deep Shadowed Eye Slit with Glowing Arcane Eyes
      ctx.fillStyle = rockOutline;
      ctx.fillRect(0, -21 + bob, 4, 2);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(1, -21 + bob, 3, 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(3, -21 + bob, 1, 1);

      // 6. Sculpted Craggy Stone Forearm & Gauntlet Fist (Not a flat white box!)
      if (isWindup) {
        ctx.fillStyle = rockOutline;
        ctx.fillRect(3, -28, 5, 8);
        ctx.fillStyle = rockMid;
        ctx.fillRect(4, -27, 3, 6);
        ctx.fillStyle = rockOutline;
        ctx.fillRect(2, -33, 7, 6);
        ctx.fillStyle = rockHi;
        ctx.fillRect(3, -32, 5, 4);
        ctx.fillStyle = rockTop;
        ctx.fillRect(4, -32, 3, 1);
        ctx.fillStyle = tc.glow;
        ctx.fillRect(5, -30, 2, 2);
      } else if (isSlamImpact) {
        ctx.fillStyle = rockOutline;
        ctx.fillRect(4, -15, 5, 8);
        ctx.fillStyle = rockMid;
        ctx.fillRect(5, -14, 3, 6);
        ctx.fillStyle = rockOutline;
        ctx.fillRect(5, -8, 8, 7);
        ctx.fillStyle = rockHi;
        ctx.fillRect(6, -7, 6, 5);
        ctx.fillStyle = rockTop;
        ctx.fillRect(7, -7, 4, 2);
        // Dark Finger/Knuckle Notches
        ctx.fillStyle = rockOutline;
        ctx.fillRect(7, -2, 1, 2);
        ctx.fillRect(9, -2, 1, 2);
        ctx.fillRect(11, -2, 1, 2);
        // Arcane Ground Shockwave + Flying Rock Debris
        ctx.fillStyle = tc.glow;
        ctx.fillRect(2, -2, 15, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(5, -2, 9, 1);
        ctx.fillStyle = rockHi;
        ctx.fillRect(14, -7, 2, 2);
        ctx.fillRect(16, -11, 2, 2);
        ctx.fillRect(12, -10, 1, 1);
      } else {
        // Resting March Pose: Tapered Forearm + Stepped Craggy Stone Fist
        ctx.fillStyle = rockOutline;
        ctx.fillRect(5, -15 + bob, 4, 6);
        ctx.fillStyle = rockMid;
        ctx.fillRect(6, -14 + bob, 2, 5);
        ctx.fillStyle = tc.glow;
        ctx.fillRect(6, -13 + bob, 1, 2); // Forearm rune line

        // Craggy Stone Fist (Stepped silhouette, shaded granite tones)
        ctx.fillStyle = rockOutline;
        ctx.fillRect(4, -10 + bob, 6, 6);
        ctx.fillStyle = rockBase;
        ctx.fillRect(5, -9 + bob, 4, 4);
        ctx.fillStyle = rockHi;
        ctx.fillRect(5, -9 + bob, 3, 2); // Top knuckle highlight
        ctx.fillStyle = rockTop;
        ctx.fillRect(6, -9 + bob, 2, 1);
        // Finger Crevices
        ctx.fillStyle = rockOutline;
        ctx.fillRect(5, -6 + bob, 1, 2);
        ctx.fillRect(7, -6 + bob, 1, 2);
      }

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 29, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // TYPE 3: ROYAL SIEGE BATTERING RAM
    // =========================================================
    if (u.type === 3) {
      const scale = u.isRoomGarrison ? 0.74 : 1.0;
      const ramShift = isAttacking ? 3 : 0;
      const wheelSpin = Math.floor(u.anim * 2) % 2;
      const wave = u.isRoomGarrison ? 0 : Math.round(Math.sin(u.anim * 2));

      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(scale * dir, scale);

      ctx.fillStyle = woodDark;
      ctx.fillRect(-8, -10, 16, 7);
      ctx.fillStyle = woodMid;
      ctx.fillRect(-7, -10, 2, 7);
      ctx.fillRect(5, -10, 2, 7);
      ctx.fillRect(-7, -10, 14, 1);

      ctx.fillStyle = steelMid;
      ctx.fillRect(-3 + Math.round(ramShift * 0.5), -10, 1, 4);
      ctx.fillRect(3 + Math.round(ramShift * 0.5), -10, 1, 4);

      ctx.fillStyle = flash ? "#ffffff" : tc.dark;
      ctx.fillRect(-9, -12, 18, 2);
      ctx.fillStyle = flash ? "#ffffff" : tc.main;
      ctx.fillRect(-7, -14, 14, 2);
      ctx.fillStyle = steelDark;
      ctx.fillRect(-5, -15, 10, 1);
      ctx.fillStyle = steelMid;
      ctx.fillRect(-4, -14, 1, 4);
      ctx.fillRect(3, -14, 1, 4);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(-8, -10, 16, 1);
      ctx.fillRect(-4, -12, 1, 1);
      ctx.fillRect(3, -12, 1, 1);

      ctx.fillStyle = woodLight;
      ctx.fillRect(-1, -19, 1, 4);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(-5, -19, 4, 2);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(-6, -18 + wave, 2, 1);

      ctx.fillStyle = woodLight;
      ctx.fillRect(-9 + ramShift, -7, 16, 3);
      ctx.fillStyle = woodDark;
      ctx.fillRect(-9 + ramShift, -5, 16, 1);
      ctx.fillStyle = steelDark;
      ctx.fillRect(-5 + ramShift, -7, 1, 3);
      ctx.fillRect(0 + ramShift, -7, 1, 3);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(5 + ramShift, -8, 1, 5);
      ctx.fillStyle = steelMid;
      ctx.fillRect(6 + ramShift, -8, 4, 5);
      ctx.fillStyle = steelBright;
      ctx.fillRect(7 + ramShift, -8, 3, 2);
      ctx.fillStyle = steelLight;
      ctx.fillRect(5 + ramShift, -9, 2, 1);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(8 + ramShift, -6, 1, 1);

      const wheels = [-6, 2];
      for (const wx of wheels) {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(wx, -5, 5, 5);
        ctx.fillStyle = woodLight;
        ctx.fillRect(wx + 1, -4, 3, 3);
        ctx.fillStyle = woodDark;
        ctx.fillRect(wx + 2, -3, 1, 1);
        ctx.fillStyle = goldTrim;
        if (wheelSpin === 0) {
          ctx.fillRect(wx + 2, -4, 1, 3);
          ctx.fillRect(wx + 1, -3, 3, 1);
        } else {
          ctx.fillRect(wx + 1, -4, 1, 1);
          ctx.fillRect(wx + 3, -2, 1, 1);
        }
      }

      ctx.restore();
      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 21, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // TYPE 1: ROYAL LONGBOWMAN
    // =========================================================
    if (u.type === 1) {
      ctx.fillStyle = woodDark;
      ctx.fillRect(ux - 2 + step, uy - 3, 2, 3);
      ctx.fillStyle = woodMid;
      ctx.fillRect(ux + 1 - step, uy - 3, 2, 3);

      ctx.fillStyle = flash ? "#ffffff" : tc.dark;
      ctx.fillRect(ux - 3, uy - 9 + bob, 6, 6);
      ctx.fillStyle = flash ? "#ffffff" : tc.main;
      ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 9 + bob, 4, 5);
      ctx.fillStyle = "#f8fafc";
      const cx = dir > 0 ? ux + 1 : ux - 2;
      ctx.fillRect(cx, uy - 8 + bob, 1, 3);
      ctx.fillRect(cx - 1, uy - 7 + bob, 3, 1);
      ctx.fillStyle = woodDark;
      ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(dir > 0 ? ux : ux - 1, uy - 5 + bob, 1, 1);

      const qx = dir > 0 ? ux - 5 : ux + 3;
      ctx.fillStyle = woodMid;
      ctx.fillRect(qx, uy - 10 + bob, 2, 5);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(qx, uy - 12 + bob, 1, 2);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(qx + 1, uy - 12 + bob, 1, 2);

      ctx.fillStyle = steelDark;
      ctx.fillRect(ux - 3, uy - 14 + bob, 6, 2);
      ctx.fillStyle = steelLight;
      ctx.fillRect(ux - 2, uy - 15 + bob, 4, 1);
      ctx.fillStyle = steelMid;
      ctx.fillRect(ux - 4, uy - 13 + bob, 8, 1);
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 12 + bob, 2, 2);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(dir > 0 ? ux + 1 : ux - 2, uy - 12 + bob, 1, 1);

      const bowX = dir > 0 ? ux + 4 : ux - 5;
      const drawPull = isAttacking ? -dir : 0;
      ctx.fillStyle = woodLight;
      ctx.fillRect(bowX, uy - 14 + bob, 1, 10);
      ctx.fillRect(dir > 0 ? bowX - 1 : bowX + 1, uy - 15 + bob, 1, 1);
      ctx.fillRect(dir > 0 ? bowX - 1 : bowX + 1, uy - 4 + bob, 1, 1);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(dir > 0 ? bowX - 1 + drawPull : bowX + 1 + drawPull, uy - 14 + bob, 1, 10);
      if (isAttacking) {
        ctx.fillStyle = goldTrim;
        ctx.fillRect(dir > 0 ? bowX : bowX - 2, uy - 10 + bob, 3, 1);
      }

      if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 19, u.hp, u.maxHp, tc.glow);
      return;
    }

    // =========================================================
    // TYPE 0: GRAND PALADIN KNIGHT & TYPE 2: TOWER-SHIELD GUARDIAN
    // =========================================================
    ctx.fillStyle = steelDeep;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 4);
    ctx.fillStyle = steelDark;
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 4);
    ctx.fillStyle = steelBright;
    ctx.fillRect(ux + 1 - step, uy - 4, 1, 2);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(ux - 2 + step, uy - 1, 2, 1);

    ctx.fillStyle = tc.dark;
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 10 + bob, 1, 7);
    ctx.fillStyle = tc.main;
    ctx.fillRect(dir > 0 ? ux - 5 : ux + 4, uy - 9 + bob, 1, 6);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(dir > 0 ? ux - 5 : ux + 4, uy - 4 + bob, 1, 1);

    ctx.fillStyle = flash ? "#ffffff" : steelDark;
    ctx.fillRect(ux - 3, uy - 10 + bob, 6, 6);
    ctx.fillStyle = flash ? "#ffffff" : tc.main;
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 10 + bob, 4, 5);
    ctx.fillStyle = goldTrim;
    const chestX = dir > 0 ? ux + 1 : ux - 2;
    ctx.fillRect(chestX, uy - 9 + bob, 1, 3);
    ctx.fillRect(chestX - 1, uy - 8 + bob, 3, 1);

    const pauldronX = dir > 0 ? ux - 4 : ux + 1;
    ctx.fillStyle = steelMid;
    ctx.fillRect(pauldronX, uy - 10 + bob, 3, 3);
    ctx.fillStyle = steelBright;
    ctx.fillRect(pauldronX, uy - 10 + bob, 3, 1);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(pauldronX + 1, uy - 9 + bob, 1, 1);

    ctx.fillStyle = goldDark;
    ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(dir > 0 ? ux : ux - 1, uy - 5 + bob, 1, 1);

    ctx.fillStyle = steelDeep;
    ctx.fillRect(ux - 3, uy - 15 + bob, 6, 5);
    ctx.fillStyle = steelMid;
    ctx.fillRect(dir > 0 ? ux - 2 : ux - 3, uy - 15 + bob, 5, 4);
    ctx.fillStyle = steelBright;
    ctx.fillRect(dir > 0 ? ux : ux - 3, uy - 14 + bob, 3, 3);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(ux - 3, uy - 15 + bob, 6, 1);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 13 + bob, 4, 1);
    ctx.fillRect(dir > 0 ? ux + 1 : ux - 2, uy - 12 + bob, 1, 2);

    ctx.fillStyle = tc.main;
    ctx.fillRect(dir > 0 ? ux - 3 : ux, uy - 17 + bob, 3, 2);
    ctx.fillStyle = tc.glow;
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 1, uy - 16 + bob, 3, 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(dir > 0 ? ux - 3 : ux + 1, uy - 17 + bob, 1, 1);

    if (u.type === 2) {
      const bashShift = isAttacking ? dir * 2 : 0;
      const shX = (dir > 0 ? ux + 1 : ux - 6) + bashShift;
      const shY = uy - 13 + bob;
      ctx.fillStyle = steelDeep;
      ctx.fillRect(shX, shY, 5, 11);
      ctx.fillStyle = tc.dark;
      ctx.fillRect(shX + 1, shY + 1, 3, 9);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(shX + 2, shY + 1, 1, 9);
      ctx.fillRect(shX + 1, shY + 4, 3, 1);
      ctx.fillStyle = steelBright;
      ctx.fillRect(shX, shY, 5, 1);
      if (isAttacking) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dir > 0 ? shX + 5 : shX - 1, shY + 2, 1, 7);
      }
    } else {
      if (isAttacking) {
        const sx = dir > 0 ? ux + 4 : ux - 13;
        ctx.fillStyle = steelBright;
        ctx.fillRect(sx, uy - 9 + bob, 9, 2);
        ctx.fillStyle = steelDark;
        ctx.fillRect(sx + 1, uy - 8 + bob, 6, 1);
        ctx.fillStyle = goldTrim;
        ctx.fillRect(dir > 0 ? ux + 3 : ux - 4, uy - 10 + bob, 1, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dir > 0 ? sx + 8 : sx - 1, uy - 14 + bob, 2, 9);
        ctx.fillStyle = tc.glow;
        ctx.fillRect(dir > 0 ? sx + 9 : sx - 2, uy - 12 + bob, 1, 6);
      } else {
        const sx = dir > 0 ? ux + 3 : ux - 5;
        ctx.fillStyle = steelBright;
        ctx.fillRect(sx, uy - 18 + bob, 2, 9);
        ctx.fillStyle = steelDark;
        ctx.fillRect(dir > 0 ? sx + 1 : sx, uy - 17 + bob, 1, 7);
        ctx.fillStyle = goldTrim;
        ctx.fillRect(sx - 1, uy - 9 + bob, 4, 1);
        ctx.fillRect(sx, uy - 7 + bob, 2, 1);
      }

      const shX = dir > 0 ? ux - 5 : ux + 1;
      const shY = uy - 11 + bob;
      ctx.fillStyle = steelBright;
      ctx.fillRect(shX, shY, 4, 5);
      ctx.fillRect(shX + 1, shY + 5, 2, 1);
      ctx.fillStyle = tc.main;
      ctx.fillRect(shX + 1, shY + 1, 2, 3);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(shX + 1, shY + 2, 2, 1);
    }

    if (!u.isRoomGarrison || u.hp < u.maxHp) drawUnitHpBar(ux, uy - 20, u.hp, u.maxHp, tc.glow);
  }
});