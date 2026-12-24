window.CLAN_REGISTRY = window.CLAN_REGISTRY || {};
window.CLAN_ORDER = window.CLAN_ORDER || [];

if (typeof window.registerClan !== "function") {
  window.registerClan = function registerClan(clanDef) {
    window.CLAN_REGISTRY[clanDef.id] = clanDef;
    if (!window.CLAN_ORDER.includes(clanDef.id)) {
      window.CLAN_ORDER.push(clanDef.id);
    }
  };
}

registerClan({
  id: "undead",
  name: "Shadow Undead",
  winTitle: () => "SHADOW UNDEAD WIN!",
  roofRgb: (side, v) => [68 + Math.floor(v * 0.4), 32 + Math.floor(v * 0.2), 96 + v],
  colors: side => ({
    main: "#581c87",
    dark: "#3b0764",
    glow: "#c084fc",
    light: "#f3e8ff",
    label: side === 0 ? "P1 UNDEAD" : "P2 UNDEAD",
    ammoLbl: "Undead Ammo:",
    troopLbl: "Undead Troops:",
    badgeClass: "undead-badge",
    panelClass: "undead-panel",
    hudClass: "undead-hud",
    selClass: "undead-sel"
  }),
  bonus: {
    foodRateMult: 1.05,
    wallArmor: 1.15,
    fireSpreadChance: 0.02
  },
  ammo: [
    { name: "Bone Bolt",    cd: 24,  speedMult: 1.18, dmg: 25, blastR: 2, fire: false, count: 1, style: "bolt" },
    { name: "Soul Flame",   cd: 72,  speedMult: 1.02, dmg: 20, blastR: 3, fire: true,  count: 1, style: "fire",
      onImpact(api, x, y) {
        if (api && typeof api.spawnFirePool === "function") {
          api.spawnFirePool(x, y, 5);
        } else if (typeof PhysicsEngine !== "undefined" && PhysicsEngine.spawnFirePool) {
          PhysicsEngine.spawnFirePool(api, x, y, 5);
        }
      }
    },
    { name: "Grave Stone",  cd: 105, speedMult: 0.90, dmg: 55, blastR: 5, fire: false, count: 1, style: "boulder" },
    { name: "Wraith Swarm", cd: 92,  speedMult: 1.05, dmg: 14, blastR: 2, fire: false, count: 3, style: "bolt" }
  ],
  units: [
    { name: "Skeleton Warrior",     food: 10, men: 1, hp: 78,  speed: 0.45, range: 12,  dmg: 12, gateDmg: 14, cd: 25, rangedType: null },
    { name: "Skeleton Archer",      food: 14, men: 1, hp: 46,  speed: 0.40, range: 225, dmg: 14, gateDmg: 2,  cd: 38, rangedType: "arrow" },
    { name: "Shield Bearer",        food: 18, men: 1, hp: 156, speed: 0.28, range: 11,  dmg: 8,  gateDmg: 11, cd: 28, rangedType: null },
    { name: "Skeleton Necromancer", food: 26, men: 1, hp: 92,  speed: 0.34, range: 170, dmg: 14, gateDmg: 6,  cd: 42, rangedType: "bolt",
      summonInterval: 600,
      summonedHp: 18,
      summonCount: 2,
      onStep(api, unit) {
        if (!unit) return;
        unit.summonTimer = (unit.summonTimer || 0) + 1;
        if (unit.summonTimer >= 600) {
          unit.summonTimer = 0;
          if (api && Array.isArray(api.units)) {
            const minionSpec = (api.getUnitSpec && api.getUnitSpec(unit.side, 0)) || { hp: 78 };
            for (let k = 0; k < 2; k++) {
              api.units.push({
                side: unit.side,
                type: 0,
                x: Math.max(12, Math.min((api.W || 400) - 12, unit.x + (k === 0 ? -8 : 8) * (unit.dir || 1))),
                y: unit.y,
                hp: 18,
                maxHp: minionSpec.hp || 78,
                cd: 0,
                swingTimer: 0,
                swingMax: 10,
                hitFlash: 2,
                anim: 0,
                isSummonedMinion: true
              });
            }
          }
        }
      }
    },
    { name: "Lich Sovereign",       food: 42, men: 3, hp: 440, speed: 0.22, range: 22,  dmg: 38, gateDmg: 68, cd: 46, rangedType: null }
  ],
  drawUnit(ctx, u, ux, uy, dir, step, bob, isAttacking, tc) {
    const face = dir === -1 ? -1 : 1;
    const flash = u.hitFlash > 0;
    const bone = flash ? "#ffffff" : "#e2e8f0";
    const boneHi = flash ? "#ffffff" : "#f8fafc";
    const boneShade = flash ? "#ffffff" : "#64748b";
    const cloak = flash ? "#ffffff" : ((tc && tc.main) || "#581c87");
    const cloakHi = flash ? "#ffffff" : "#7e22ce";
    const cloakDark = flash ? "#ffffff" : ((tc && tc.dark) || "#3b0764");
    const glow = flash ? "#ffffff" : ((tc && tc.glow) || "#c084fc");
    const glowBright = flash ? "#ffffff" : ((tc && tc.light) || "#f3e8ff");
    const iron = flash ? "#ffffff" : "#94a3b8";
    const ironDark = flash ? "#ffffff" : "#334155";
    const voidBg = "#090612";
    const isPreview = !window.GameRenderer;

    const phase = typeof u.anim === "number" ? u.anim : (step * 0.6);
    const wave = Math.sin(phase * 1.15);
    const frontSwing = Math.round(wave * 1.8);
    const backSwing = Math.round(-wave * 1.8);
    const frontLift = wave > 0.45 ? 1 : 0;
    const backLift = wave < -0.45 ? 1 : 0;

    const swingMax = Math.max(1, u.swingMax || 18);
    const hitProgress = isAttacking
      ? Math.max(0, Math.min(1, 1 - ((u.swingTimer != null ? u.swingTimer : swingMax * 0.5) / swingMax)))
      : 0;

    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const drawSkull = (cx, topY, wide = false) => {
      const wOff = wide ? 1 : 0;
      px(cx - 2 - wOff, topY, 5 + wOff * 2, 1, boneHi);
      px(cx - 3 - wOff, topY + 1, 7 + wOff * 2, 2, bone);
      px(cx - 3 - wOff, topY + 3, 7 + wOff * 2, 1, boneShade);
      px(cx - 2 - wOff, topY + 3, 2, 1, voidBg);
      px(cx + 1 + wOff, topY + 3, 2, 1, voidBg);
      px(cx - 1 - wOff, topY + 3, 1, 1, glowBright);
      px(cx + 1 + wOff, topY + 3, 1, 1, glowBright);
      px(cx - 2 - wOff, topY + 4, 1, 1, boneShade);
      px(cx, topY + 4, 1, 1, voidBg);
      px(cx + 2 + wOff, topY + 4, 1, 1, boneShade);
      px(cx - 1 - wOff, topY + 5, 3 + wOff * 2, 1, bone);
      px(cx - 1 - wOff, topY + 6, 1, 1, boneShade);
      px(cx + 1 + wOff, topY + 6, 1, 1, boneShade);
    };

    const drawBody = (wide = false) => {
      const rw = wide ? 4 : 3;
      px(0, -14, 1, 8, boneShade);
      px(-2, -7, 5, 2, boneShade);
      px(-2, -7, 5, 1, bone);

      px(-rw, -13, rw * 2 + 1, 1, bone);
      px(-rw, -11, rw * 2 + 1, 1, bone);
      px(-(rw - 1), -9, (rw - 1) * 2 + 1, 1, boneShade);

      px(-1 + backSwing, -5, 1, 2, boneShade);
      px(-2 + backSwing, -3 - backLift, 1, 2, boneShade);
      px(-3 + backSwing, -1 - backLift, 2, 1, boneShade);

      px(1 + frontSwing, -5, 1, 2, bone);
      px(2 + frontSwing, -3 - frontLift, 1, 2, bone);
      px(2 + frontSwing, -1 - frontLift, 2, 1, bone);
    };

    // =========================================================
    // TYPE 4: LICH SOVEREIGN (Dragging Axe + Smash Hit)
    // =========================================================
    if (u.type === 4) {
      const s = isPreview ? 1.85 : 1.45;
      const isWindup = isAttacking && hitProgress < 0.45;
      const isSmash = isAttacking && hitProgress >= 0.45;
      const lungeX = isSmash ? 3 : 0;

      ctx.save();
      ctx.translate(ux + lungeX * face, uy);
      ctx.scale(s * face, s);

      px(-9, -16, 6, 13, cloakDark);
      px(-7, -15, 3, 10, cloak);
      px(-9, -4, 2, 2, glow);

      drawBody(true);
      px(-4 + backSwing, -2 - backLift, 3, 2, ironDark);
      px(2 + frontSwing, -2 - frontLift, 3, 2, ironDark);

      px(0, -12, 1, 3, glowBright);

      px(-8, -16, 3, 4, cloakHi);
      px(5, -16, 3, 4, cloakHi);
      px(-8, -17, 3, 1, boneHi);
      px(5, -17, 3, 1, boneHi);

      drawSkull(0, -22, true);
      px(-4, -24, 9, 1, iron);
      px(-4, -27, 1, 3, boneHi);
      px(0, -28, 1, 4, glowBright);
      px(4, -27, 1, 3, boneHi);

      if (isWindup) {
        px(-5, -17, 2, 4, boneShade);
        px(3, -17, 2, 4, bone);
        px(4, -21, 2, 4, boneHi);

        ctx.save();
        ctx.translate(5, -21);
        ctx.rotate(-1.05);
        px(-1, 0, 3, 2, boneHi);
        px(1, -12, 2, 14, ironDark);
        px(2, -12, 1, 14, iron);
        px(3, -13, 3, 7, boneHi);
        px(6, -12, 2, 5, bone);
        px(7, -11, 1, 3, glowBright);
        ctx.restore();
      } else if (isSmash) {
        px(2, -13, 2, 3, bone);
        px(4, -12, 3, 2, boneHi);
        px(5, -10, 3, 2, boneHi);

        px(6, -12, 2, 11, ironDark);
        px(7, -12, 1, 11, iron);
        px(8, -2, 3, 4, boneHi);
        px(11, -1, 2, 3, bone);
        px(13, 0, 1, 2, glowBright);

        px(5, -2, 10, 2, glowBright);
        px(3, -5, 3, 2, glow);
        px(14, -5, 3, 2, glow);
        px(8, -6, 2, 2, boneHi);
      } else {
        px(-5, -13, 2, 3, boneShade);
        px(-6, -10, 2, 3, bone);
        px(-7, -7, 3, 2, boneHi);

        px(-7, -8, 2, 2, ironDark);
        px(-9, -6, 2, 2, iron);
        px(-11, -4, 2, 2, ironDark);
        px(-13, -2, 2, 2, iron);

        px(-15, -3, 3, 4, boneHi);
        px(-17, -2, 2, 3, bone);
        px(-18, -1, 2, 1, glowBright);
        px(-16, 0, 4, 1, glow);
      }

      ctx.restore();
      return;
    }

    // =========================================================
    // TYPE 3: SKELETON NECROMANCER KING
    // =========================================================
    if (u.type === 3) {
      const s = isPreview ? 1.72 : 1.35;
      const cyclePos = ((u.summonTimer || 0) % 600) / 600;
      const isCharged = cyclePos > 0.82 || isAttacking;
      const staffRaise = isAttacking ? (hitProgress < 0.5 ? -2 : -1) : 0;

      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(s * face, s);

      px(-7, -23, 2, 2, glow);
      px(6, -24 + staffRaise, 2, 2, isCharged ? glowBright : glow);
      px(-8, -17, 1, 1, glowBright);

      px(-5, -15, 10, 13, cloakDark);
      px(-4, -15, 8, 12, cloak);
      px(-5, -2, 2, 2, cloakDark);
      px(-2, -2, 2, 2, cloakHi);
      px(1, -2, 2, 2, cloakDark);
      px(3, -2, 2, 2, glow);

      px(-2, -13, 5, 1, bone);
      px(-2, -11, 5, 1, boneShade);
      px(0, -12, 1, 3, glowBright);

      drawSkull(0, -21, false);
      px(-3, -23, 7, 2, iron);
      px(-3, -25, 1, 2, boneHi);
      px(0, -26, 1, 3, glowBright);
      px(3, -25, 1, 2, boneHi);

      px(-4, -11, 2, 2, bone);
      px(-5, -9, 2, 2, boneHi);
      px(-6, -10, 3, 1, iron);
      px(-6, -9, 3, 4, "#1e1b4b");
      px(-6, -9, 3, 1, boneHi);
      px(-5, -8, 1, 2, isCharged ? glowBright : glow);

      px(3, -11 + staffRaise, 3, 2, bone);
      px(5, -11 + staffRaise, 3, 2, boneHi);
      px(7, -21 + staffRaise, 1, 20, iron);
      px(6, -24 + staffRaise, 3, 3, isCharged ? glowBright : glow);

      ctx.restore();
      return;
    }

    const warriorLunge = (u.type === 0 && isAttacking && hitProgress >= 0.45) ? 2 : 0;
    ctx.save();
    ctx.translate(ux + warriorLunge * face, uy);
    if (isPreview) ctx.scale(1.72 * face, 1.72);
    else ctx.scale(face, 1);

    // =========================================================
    // TYPE 1: SKELETON ARCHER
    // =========================================================
    if (u.type === 1) {
      px(-4, -13, 2, 6, cloakDark);
      px(-4, -14, 1, 1, glow);
      px(-2, -14, 1, 1, glowBright);

      drawBody(false);
      drawSkull(0, -21, false);

      const drawPull = isAttacking ? (hitProgress < 0.55 ? -1 : 1) : 0;
      px(0, -11, 2, 2, bone);
      px(2, -11, 2, 2, boneHi);
      px(4, -16, 1, 2, iron);
      px(5, -14, 1, 2, bone);
      px(6, -12, 1, 4, boneHi);
      px(5, -8, 1, 2, bone);
      px(4, -6, 1, 2, iron);

      const tipX = isAttacking ? (hitProgress >= 0.55 ? 11 : 8) : 7;
      px(1 + drawPull, -11, Math.max(4, tipX - 1 - drawPull), 1, boneHi);
      px(tipX, -12, 2, 1, glowBright);
      px(tipX, -10, 2, 1, glow);

      ctx.restore();
      return;
    }

    // =========================================================
    // TYPE 2: SHIELD BEARER
    // =========================================================
    if (u.type === 2) {
      const shieldPush = isAttacking ? (hitProgress < 0.35 ? 0 : 2) : 0;

      drawBody(false);
      drawSkull(-1, -21, false);

      px(0, -12, 2 + shieldPush, 2, bone);
      px(0, -8, 2 + shieldPush, 2, bone);
      px(1 + shieldPush, -12, 2, 2, boneHi);
      px(1 + shieldPush, -8, 2, 2, boneHi);

      px(3 + shieldPush, -17, 5, 15, cloakDark);
      px(3 + shieldPush, -17, 5, 1, boneHi);
      px(3 + shieldPush, -3, 5, 1, boneHi);
      px(4 + shieldPush, -16, 1, 13, iron);
      px(5 + shieldPush, -15, 2, 11, cloak);
      px(5 + shieldPush, -11, 2, 3, glowBright);

      ctx.restore();
      return;
    }

    // =========================================================
    // TYPE 0: SKELETON WARRIOR (Sword Upright In Front + Slash)
    // =========================================================
    drawBody(false);
    px(-4, -14, 2, 3, cloakHi);
    px(-4, -14, 2, 1, boneShade);

    drawSkull(0, -21, false);

    if (isAttacking && hitProgress < 0.45) {
      px(-3, -12, 2, 3, boneShade);
      px(1, -12, 2, 3, bone);
      px(3, -14, 2, 3, boneHi);
      px(2, -15, 5, 1, iron);
      px(3, -21, 2, 6, bone);
      px(3, -21, 1, 6, boneHi);
      px(3, -22, 2, 2, glowBright);
    } else if (isAttacking && hitProgress >= 0.45) {
      px(1, -12, 3, 2, boneShade);
      px(3, -11, 3, 2, boneHi);
      px(5, -11, 1, 5, iron);
      px(6, -10, 6, 2, bone);
      px(6, -10, 6, 1, boneHi);
      px(12, -10, 2, 2, glowBright);
      px(9, -13, 2, 1, glow);
    } else {
      px(-3, -12, 1, 3, boneShade);
      px(1, -11, 2, 2, bone);
      px(3, -12, 2, 2, boneHi);
      px(2, -13, 5, 1, iron);
      px(3, -19, 2, 6, bone);
      px(3, -19, 1, 6, boneHi);
      px(3, -20, 2, 2, glowBright);
    }

    ctx.restore();
  }
});