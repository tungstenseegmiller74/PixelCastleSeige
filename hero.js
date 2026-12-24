window.HERO_SPECS = {
  knights: {
    name: "Sir Roland",
    speed: 0.82,
    dmg: 28,
    range: 19,
    cd: 20,
    slashColor: "#fde047"
  },
  vikings: {
    name: "Jarl Ragnar",
    speed: 0.90,
    dmg: 32,
    range: 18,
    cd: 21,
    slashColor: "#c084fc"
  },
  greeks: {
    name: "Leonidas",
    speed: 0.85,
    dmg: 26,
    range: 23,
    cd: 18,
    slashColor: "#fef08a"
  },
  samurai: {
    name: "Lord Takeda",
    speed: 0.95,
    dmg: 30,
    range: 20,
    cd: 17,
    slashColor: "#fb7185"
  },
  undead: {
    name: "Dread Baron",
    speed: 0.88,
    dmg: 31,
    range: 20,
    cd: 19,
    slashColor: "#c084fc"
  }
};

window.HeroSystem = {
  state: [
    { charge: 300, maxCharge: 1200, energy: 0, maxEnergy: 660, active: false, hero: null },
    { charge: 300, maxCharge: 1200, energy: 0, maxEnergy: 660, active: false, hero: null }
  ],
  touchInput: [
    { left: false, right: false, jump: false, attack: false },
    { left: false, right: false, jump: false, attack: false }
  ],
  _hooksInstalled: false,
  _touchBound: false,

  reset() {
    for (let side = 0; side < 2; side++) {
      this.state[side] = {
        charge: 300,
        maxCharge: 1200,
        energy: 0,
        maxEnergy: 660,
        active: false,
        hero: null
      };
      this.touchInput[side] = { left: false, right: false, jump: false, attack: false };
    }
    this.syncMobileBar();
    this.updateUI();
  },

  getSpec(side) {
    const clanId = sideClans[side] || "knights";
    const base = window.HERO_SPECS[clanId] || window.HERO_SPECS.knights;
    if (side === 0 && window._activeCampaignBattle && window.CampaignUpgrades && typeof window.CampaignUpgrades.getMultipliers === "function") {
      const mults = window.CampaignUpgrades.getMultipliers("hero");
      return {
        ...base,
        speed: base.speed * (mults.spdMult || 1),
        dmg: Math.round(base.dmg * (mults.dmgMult || 1)),
        _hpMult: mults.hpMult || 1
      };
    }
    return base;
  },

  isHeroActive(side) {
    return this.state[side].active && this.state[side].hero !== null;
  },

  canSummon(side) {
    const st = this.state[side];
    return !st.active && st.charge >= st.maxCharge && !gameOver && !buildMode && !onStartScreen;
  },

  addCharge(side, amount) {
    const st = this.state[side];
    if (st.active) return;
    const bonus = (side === 0 && window._activeCampaignBattle && window.CampaignUpgrades && typeof window.CampaignUpgrades.getMultipliers === "function")
      ? (window.CampaignUpgrades.getMultipliers("hero").spdMult || 1)
      : 1;
    st.charge = Math.min(st.maxCharge, st.charge + amount * bonus);
  },

  summon(side) {
    if (!this.canSummon(side)) return false;
    const st = this.state[side];
    const tc = getTeamColors(side);
    const spawnX = side === 0 ? 84 : W - 84;
    const spec = this.getSpec(side);
    const hpBonusMult = (side === 0 && spec._hpMult) ? spec._hpMult : 1;

    st.charge = 0;
    st.maxEnergy = Math.round(660 * (1 + (hpBonusMult - 1) * 0.45));
    st.energy = st.maxEnergy;
    st.active = true;
    this.touchInput[side] = { left: false, right: false, jump: false, attack: false };
    st.hero = {
      side,
      clan: sideClans[side] || "knights",
      x: spawnX,
      y: getGroundSurfaceY(spawnX),
      vy: 0,
      onGround: true,
      facing: side === 0 ? 1 : -1,
      cd: 0,
      swingTimer: 0,
      swingMax: 12,
      hitFlash: 0,
      anim: 0
    };

    SFX.chime();
    for (let i = 0; i < 12; i++) {
      addPuff(spawnX + (Math.random() * 12 - 6), st.hero.y - 4 - Math.random() * 12, tc.glow);
    }

    this.syncMobileBar();
    this.updateUI();
    return true;
  },

  dismiss(side) {
    const st = this.state[side];
    if (!st.active) return;
    if (st.hero) {
      const tc = getTeamColors(side);
      for (let i = 0; i < 8; i++) {
        addPuff(st.hero.x + (Math.random() * 8 - 4), st.hero.y - 6 - Math.random() * 10, tc.glow);
      }
    }
    st.active = false;
    st.energy = 0;
    st.hero = null;
    this.touchInput[side] = { left: false, right: false, jump: false, attack: false };
    this.syncMobileBar();
    this.updateUI();
  },

  performAttack(side) {
    const st = this.state[side];
    const h = st.hero;
    if (!h || h.cd > 0) return;

    const spec = this.getSpec(side);
    const tc = getTeamColors(side);
    h.cd = spec.cd;
    h.swingMax = 12;
    h.swingTimer = h.swingMax;
    SFX.impact(true);

    const strikeX = h.x + h.facing * (spec.range * 0.65);
    addPuff(strikeX, h.y - 7, tc.glow);
    addPuff(strikeX + h.facing * 4, h.y - 9, "#ffffff");

    for (const other of units) {
      if (other.side === side || other.hp <= 0) continue;
      const dx = other.x - h.x;
      const inFront = h.facing === 1 ? (dx >= -4 && dx <= spec.range + 4) : (dx <= 4 && dx >= -(spec.range + 4));
      if (inFront && Math.abs(other.y - h.y) <= 18) {
        other.hp -= spec.dmg;
        other.hitFlash = 5;
        const kb = other.type === 4 ? 3 : 9;
        other.x = Math.max(14, Math.min(W - 14, other.x + h.facing * kb));
        addPuff(other.x, other.y - 7, tc.glow);
        if (other.hp <= 0) {
          teams[side].gold += 8;
        }
      }
    }

    const enemySt = this.state[1 - side];
    if (enemySt.active && enemySt.hero) {
      const eh = enemySt.hero;
      const dx = eh.x - h.x;
      const inFront = h.facing === 1 ? (dx >= -4 && dx <= spec.range + 4) : (dx <= 4 && dx >= -(spec.range + 4));
      if (inFront && Math.abs(eh.y - h.y) <= 18) {
        eh.hitFlash = 6;
        eh.x = Math.max(14, Math.min(W - 14, eh.x + h.facing * 8));
        enemySt.energy = Math.max(0, enemySt.energy - spec.dmg * 2.2);
        addPuff(eh.x, eh.y - 8, "#ffffff");
      }
    }

    const enemyGate = gates[1 - side];
    if (enemyGate && enemyGate.hp > 0) {
      const gdx = enemyGate.x - h.x;
      const gateInFront = h.facing === 1 ? (gdx >= -2 && gdx <= spec.range + 3) : (gdx <= 2 && gdx >= -(spec.range + 3));
      if (gateInFront) {
        damageGate(1 - side, Math.round(spec.dmg * 0.7));
      }
    }
  },

  step() {
    if (gameOver || buildMode || onStartScreen) return;
    if (!this._touchBound) this.bindTouchControls();

    for (let side = 0; side < 2; side++) {
      const st = this.state[side];
      if (!st.active) {
        const chargeGain = (side === 0 && window._activeCampaignBattle && window.CampaignUpgrades && typeof window.CampaignUpgrades.getMultipliers === "function")
          ? (window.CampaignUpgrades.getMultipliers("hero").spdMult || 1)
          : 1;
        st.charge = Math.min(st.maxCharge, st.charge + chargeGain);
        if (side === 1 && aiEnabled && this.canSummon(1)) {
          if (typeof shouldAiSummonHero !== "function" || shouldAiSummonHero(getSharedApi(), 1)) {
            this.summon(1);
          }
        } else if (side === 0 && aiVsAi && this.canSummon(0)) {
          if (typeof shouldAiSummonHero !== "function" || shouldAiSummonHero(getSharedApi(), 0)) {
            this.summon(0);
          }
        }
        continue;
      }

      const h = st.hero;
      if (!h) {
        this.dismiss(side);
        continue;
      }

      st.energy -= 1;
      if (st.energy <= 0) {
        this.dismiss(side);
        continue;
      }

      const spec = this.getSpec(side);
      if (h.cd > 0) h.cd--;
      if (h.swingTimer > 0) h.swingTimer--;
      if (h.hitFlash > 0) h.hitFlash--;

      let moveDir = 0;
      let wantJump = false;
      let wantAttack = false;

      const isControlledByAI = (side === 1 && aiEnabled) || (side === 0 && aiVsAi);
      const tIn = this.touchInput[side];

      if (isControlledByAI) {
        if (typeof getAiHeroControl === "function") {
          const ctrl = getAiHeroControl(getSharedApi(), side, h, spec);
          moveDir = ctrl.moveDir;
          wantJump = ctrl.wantJump;
          wantAttack = ctrl.wantAttack;
        }
      } else if (side === 0) {
        if (heldKeys.has("a") || heldKeys.has("A") || tIn.left) moveDir -= 1;
        if (heldKeys.has("d") || heldKeys.has("D") || tIn.right) moveDir += 1;
        if (heldKeys.has("w") || heldKeys.has("W") || tIn.jump) wantJump = true;
        if (heldKeys.has(" ") || heldKeys.has("f") || heldKeys.has("F") || tIn.attack) wantAttack = true;
      } else {
        if (heldKeys.has("ArrowLeft") || tIn.left) moveDir -= 1;
        if (heldKeys.has("ArrowRight") || tIn.right) moveDir += 1;
        if (heldKeys.has("ArrowUp") || tIn.jump) wantJump = true;
        if (heldKeys.has("Enter") || heldKeys.has("/") || tIn.attack) wantAttack = true;
      }

      if (moveDir !== 0) {
        h.facing = moveDir;
        h.x += moveDir * spec.speed;
        h.anim += 0.24;
      }

      const minX = side === 0 ? 68 : 82;
      const maxX = side === 0 ? W - 82 : W - 68;
      h.x = Math.max(minX, Math.min(maxX, h.x));

      const groundY = getGroundSurfaceY(h.x);
      if (wantJump && h.onGround) {
        h.vy = -3.4;
        h.onGround = false;
      }

      if (!h.onGround) {
        h.y += h.vy;
        h.vy += 0.22;
        if (h.y >= groundY) {
          h.y = groundY;
          h.vy = 0;
          h.onGround = true;
        }
      } else {
        h.y = groundY;
      }

      if (wantAttack) {
        this.performAttack(side);
      }

      const enemySide = 1 - side;

      for (const u of units) {
        if (u.side !== enemySide || u.hp <= 0) continue;
        const uSpec = getUnitSpec(u.side, u.type);
        if (Math.abs(u.x - h.x) <= uSpec.range + 2 && Math.abs(u.y - h.y) <= 14 && u.cd === 0) {
          u.cd = uSpec.cd;
          u.swingMax = 10;
          u.swingTimer = 10;
          this.damageHeroFromEnemy(side, uSpec.dmg);
        }
      }

      if (st.active && st.hero && Array.isArray(projectiles)) {
        for (let pi = projectiles.length - 1; pi >= 0; pi--) {
          const p = projectiles[pi];
          if (p.side !== enemySide) continue;
          if (Math.abs(p.x - h.x) <= 6 && Math.abs(p.y - (h.y - 8)) <= 9) {
            const pDmg = p.dmg || 16;
            const knockDir = p.vx >= 0 ? 1 : -1;
            h.x = Math.max(minX, Math.min(maxX, h.x + knockDir * 4));
            SFX.impact(pDmg >= 25);
            addPuff(p.x, p.y, "#fde047");
            projectiles.splice(pi, 1);
            this.damageHeroFromEnemy(side, pDmg * 1.1);
            if (!st.active) break;
          }
        }
      }
    }
  },

  damageHeroFromEnemy(side, dmg) {
    const st = this.state[side];
    if (!st.active || !st.hero) return;
    st.hero.hitFlash = 4;
    const armorMult = (side === 0 && window._activeCampaignBattle && window.CampaignUpgrades && typeof window.CampaignUpgrades.getMultipliers === "function")
      ? (window.CampaignUpgrades.getMultipliers("hero").hpMult || 1)
      : 1;
    st.energy = Math.max(0, st.energy - (dmg * 1.5) / Math.max(1, armorMult * 0.75));
    if (st.energy <= 0) {
      this.dismiss(side);
    }
  },

  drawKnightHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc) {
    const steelDeep = "#1e293b";
    const steelDark = "#475569";
    const steelMid = "#94a3b8";
    const steelBright = "#e2e8f0";
    const goldDark = "#b45309";
    const goldTrim = "#facc15";

    ctx.fillStyle = steelDeep;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 4);
    ctx.fillStyle = steelDark;
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 4);
    ctx.fillStyle = steelBright;
    ctx.fillRect(ux + 1 - step, uy - 4, 1, 2);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(ux - 2 + step, uy - 1, 2, 1);

    ctx.fillStyle = tc.dark;
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 11 + bob, 1, 8);
    ctx.fillStyle = tc.main;
    ctx.fillRect(dir > 0 ? ux - 5 : ux + 4, uy - 10 + bob, 1, 7);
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

    ctx.fillStyle = goldTrim;
    ctx.fillRect(dir > 0 ? ux - 2 : ux, uy - 17 + bob, 2, 1);
    ctx.fillStyle = tc.main;
    ctx.fillRect(dir > 0 ? ux - 3 : ux, uy - 18 + bob, 3, 2);
    ctx.fillStyle = tc.glow;
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 1, uy - 17 + bob, 3, 2);

    if (isAttacking) {
      const sx = dir > 0 ? ux + 4 : ux - 14;
      ctx.fillStyle = steelBright;
      ctx.fillRect(sx, uy - 9 + bob, 10, 2);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(dir > 0 ? ux + 3 : ux - 4, uy - 10 + bob, 1, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(dir > 0 ? sx + 9 : sx - 1, uy - 15 + bob, 2, 10);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(dir > 0 ? sx + 10 : sx - 2, uy - 13 + bob, 1, 7);
    } else {
      const sx = dir > 0 ? ux + 3 : ux - 5;
      ctx.fillStyle = steelBright;
      ctx.fillRect(sx, uy - 19 + bob, 2, 10);
      ctx.fillStyle = steelDark;
      ctx.fillRect(dir > 0 ? sx + 1 : sx, uy - 18 + bob, 1, 8);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(sx - 1, uy - 9 + bob, 4, 1);
      ctx.fillRect(sx, uy - 7 + bob, 2, 1);
    }

    const shX = dir > 0 ? ux - 5 : ux + 1;
    const shY = uy - 11 + bob;
    ctx.fillStyle = goldTrim;
    ctx.fillRect(shX, shY, 4, 5);
    ctx.fillRect(shX + 1, shY + 5, 2, 1);
    ctx.fillStyle = tc.main;
    ctx.fillRect(shX + 1, shY + 1, 2, 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(shX + 1, shY + 2, 2, 1);
  },

  drawVikingHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc) {
    const furDark = "#475569";
    const furMid = "#94a3b8";
    const ironDark = "#475569";
    const ironMid = "#94a3b8";
    const ironBright = "#e2e8f0";
    const hairGold = "#d97706";
    const hairBright = "#facc15";
    const goldTrim = "#facc15";

    ctx.fillStyle = "#451a03";
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 4);
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 4);
    ctx.fillStyle = furMid;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 1);
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 1);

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

    if (isAttacking) {
      const sx = dir > 0 ? ux + 4 : ux - 14;
      ctx.fillStyle = ironBright;
      ctx.fillRect(sx, uy - 9 + bob, 10, 2);
      ctx.fillStyle = ironDark;
      ctx.fillRect(sx + 1, uy - 8 + bob, 7, 1);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(dir > 0 ? ux + 3 : ux - 4, uy - 10 + bob, 1, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(dir > 0 ? sx + 9 : sx - 1, uy - 14 + bob, 2, 9);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(dir > 0 ? sx + 10 : sx - 2, uy - 12 + bob, 1, 6);
    } else {
      const sx = dir > 0 ? ux + 4 : ux - 6;
      ctx.fillStyle = ironBright;
      ctx.fillRect(sx, uy - 18 + bob, 2, 9);
      ctx.fillStyle = ironDark;
      ctx.fillRect(dir > 0 ? sx + 1 : sx, uy - 17 + bob, 1, 7);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(sx - 1, uy - 9 + bob, 4, 1);
    }

    const shX = dir > 0 ? ux - 5 : ux;
    const shY = uy - 11 + bob;
    ctx.fillStyle = ironBright;
    ctx.fillRect(shX + 1, shY, 3, 6);
    ctx.fillRect(shX, shY + 1, 5, 4);
    ctx.fillStyle = tc.main;
    ctx.fillRect(shX + 1, shY + 1, 3, 4);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(shX + 2, shY + 2, 1, 2);
  },

  drawGreekHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc) {
    const bronzeMid = "#b45309";
    const bronzeBright = "#f59e0b";
    const bronzeGleam = "#fef08a";
    const woodLight = "#92400e";

    ctx.fillStyle = bronzeMid;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 4);
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 4);
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(ux + 1 - step, uy - 4, 1, 2);

    ctx.fillStyle = tc.dark;
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 10 + bob, 1, 7);
    ctx.fillStyle = tc.main;
    ctx.fillRect(dir > 0 ? ux - 5 : ux + 4, uy - 9 + bob, 1, 6);

    ctx.fillStyle = flash ? "#ffffff" : bronzeMid;
    ctx.fillRect(ux - 3, uy - 10 + bob, 6, 5);
    ctx.fillStyle = flash ? "#ffffff" : bronzeBright;
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 3, uy - 10 + bob, 4, 4);
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 9 + bob, 2, 1);
    ctx.fillStyle = tc.main;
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

    ctx.fillStyle = tc.main;
    ctx.fillRect(ux - 3, uy - 17 + bob, 6, 2);
    ctx.fillStyle = tc.dark;
    ctx.fillRect(ux - 2, uy - 18 + bob, 4, 1);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(dir > 0 ? ux - 4 : ux + 3, uy - 16 + bob, 1, 3);

    const sx = isAttacking ? (dir > 0 ? ux + 4 : ux - 16) : (dir > 0 ? ux + 1 : ux - 13);
    ctx.fillStyle = woodLight;
    ctx.fillRect(sx, uy - 8 + bob, 12, 1);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(dir > 0 ? sx + 12 : sx - 3, uy - 8 + bob, 3, 1);
    if (isAttacking) {
      ctx.fillStyle = bronzeGleam;
      ctx.fillRect(dir > 0 ? sx + 14 : sx - 4, uy - 9 + bob, 2, 3);
    }

    const shX = dir > 0 ? ux - 5 : ux - 4;
    const shY = uy - 10 + bob;
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(shX + 2, shY, 5, 8);
    ctx.fillRect(shX + 1, shY + 1, 7, 6);
    ctx.fillRect(shX, shY + 2, 9, 4);
    ctx.fillStyle = tc.main;
    ctx.fillRect(shX + 2, shY + 1, 5, 6);
    ctx.fillRect(shX + 1, shY + 2, 7, 4);
    ctx.fillStyle = bronzeGleam;
    ctx.fillRect(shX + 4, shY + 2, 1, 1);
    ctx.fillRect(shX + 3, shY + 3, 1, 2);
    ctx.fillRect(shX + 5, shY + 3, 1, 2);
    ctx.fillRect(shX + 2, shY + 5, 1, 2);
    ctx.fillRect(shX + 6, shY + 5, 1, 2);
  },

  drawSamuraiHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc) {
    const armorBlack = "#0f172a";
    const goldTrim = "#facc15";

    ctx.fillStyle = armorBlack;
    ctx.fillRect(ux - 2 + step, uy - 4, 2, 4);
    ctx.fillRect(ux + 1 - step, uy - 4, 2, 4);
    ctx.fillStyle = tc.dark;
    ctx.fillRect(ux - 2 + step, uy - 3, 2, 2);
    ctx.fillRect(ux + 1 - step, uy - 3, 2, 2);

    ctx.fillStyle = flash ? "#ffffff" : armorBlack;
    ctx.fillRect(ux - 3, uy - 9 + bob, 6, 6);
    ctx.fillStyle = flash ? "#ffffff" : tc.main;
    ctx.fillRect(dir > 0 ? ux - 1 : ux - 2, uy - 9 + bob, 3, 5);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(ux - 3, uy - 7 + bob, 6, 1);
    ctx.fillRect(ux - 3, uy - 5 + bob, 6, 1);

    const sodeX = dir > 0 ? ux - 4 : ux + 2;
    ctx.fillStyle = tc.glow;
    ctx.fillRect(sodeX, uy - 9 + bob, 2, 3);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(sodeX, uy - 8 + bob, 2, 1);

    ctx.fillStyle = armorBlack;
    ctx.fillRect(ux - 4, uy - 12 + bob, 8, 2);
    ctx.fillRect(ux - 3, uy - 14 + bob, 6, 2);
    ctx.fillStyle = tc.glow;
    ctx.fillRect(ux - 3, uy - 12 + bob, 6, 1);
    ctx.fillStyle = goldTrim;
    ctx.fillRect(dir > 0 ? ux + 1 : ux - 2, uy - 16 + bob, 2, 3);
    ctx.fillRect(dir > 0 ? ux - 1 : ux, uy - 15 + bob, 1, 2);
    ctx.fillStyle = "#fed7aa";
    ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 11 + bob, 2, 1);
    ctx.fillStyle = tc.dark;
    ctx.fillRect(dir > 0 ? ux : ux - 2, uy - 10 + bob, 2, 1);

    if (isAttacking) {
      const sx = dir > 0 ? ux + 3 : ux - 13;
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(sx, uy - 9 + bob, 10, 1);
      ctx.fillStyle = tc.glow;
      ctx.fillRect(dir > 0 ? sx + 8 : sx - 1, uy - 13 + bob, 3, 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(dir > 0 ? sx + 10 : sx - 1, uy - 12 + bob, 1, 5);
    } else {
      const sx = dir > 0 ? ux + 2 : ux - 4;
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(sx, uy - 18 + bob, 1, 10);
      ctx.fillStyle = goldTrim;
      ctx.fillRect(sx - 1, uy - 8 + bob, 3, 1);
    }
  },

  drawHero(ctx, side) {
    const st = this.state[side];
    if (!st.active || !st.hero) return;
    const h = st.hero;
    const tc = getTeamColors(side);
    const ux = Math.round(h.x);
    const uy = Math.round(h.y);
    const dir = h.facing;
    const step = h.onGround ? Math.round(Math.sin(h.anim) * 1.4) : 1;
    const bob = h.onGround ? Math.abs(Math.round(Math.cos(h.anim) * 0.8)) : 0;
    const isAttacking = h.swingTimer > 0;
    const flash = h.hitFlash > 0;

    ctx.fillStyle = "rgba(9, 13, 22, 0.45)";
    ctx.fillRect(ux - 5, getGroundSurfaceY(ux), 10, 1);
    ctx.fillStyle = tc.glow;
    ctx.fillRect(ux - 4, uy, 8, 1);

    if (h.clan === "vikings") {
      this.drawVikingHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc);
    } else if (h.clan === "greeks") {
      this.drawGreekHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc);
    } else if (h.clan === "samurai") {
      this.drawSamuraiHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc);
    } else {
      this.drawKnightHero(ctx, ux, uy, dir, step, bob, isAttacking, flash, tc);
    }

    const pct = Math.max(0, st.energy / st.maxEnergy);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(ux - 6, uy - 21, 12, 4);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(ux - 5, uy - 20, 10, 2);
    ctx.fillStyle = pct > 0.3 ? tc.glow : "#f97316";
    ctx.fillRect(ux - 5, uy - 20, Math.max(1, Math.round(pct * 10)), 2);
  },

  drawAll(ctx) {
    this.drawHero(ctx, 0);
    this.drawHero(ctx, 1);
  },

  syncMobileBar() {
    if (typeof syncBottomBarLayout === "function") {
      syncBottomBarLayout();
    }
  },

  updateUI() {
    for (let side = 0; side < 2; side++) {
      const btn = document.getElementById(`hero-btn-${side}`);
      if (!btn) continue;
      const st = this.state[side];
      const spec = this.getSpec(side);
      const keyPrefix = side === 0 ? "[H] " : "[B] ";
      btn.classList.remove("ready", "active-hero");

      if (st.active) {
        const secLeft = Math.max(0, Math.ceil(st.energy / 60));
        btn.textContent = `${spec.name} (${secLeft}s)`;
        btn.classList.add("active-hero");
        btn.disabled = true;
      } else if (st.charge >= st.maxCharge) {
        btn.textContent = `${keyPrefix}${spec.name} READY!`;
        btn.classList.add("ready");
        btn.disabled = false;
      } else {
        const pct = Math.floor((st.charge / st.maxCharge) * 100);
        btn.textContent = `${keyPrefix}HERO ${pct}%`;
        btn.disabled = true;
      }
    }
    this.syncMobileBar();
  },

  bindTouchControls() {
    const btns = document.querySelectorAll(".ht-btn[data-side][data-act]");
    if (!btns.length) return;
    this._touchBound = true;

    btns.forEach(btn => {
      const side = parseInt(btn.dataset.side, 10);
      const act = btn.dataset.act;
      let activePid = null;

      const setVal = v => {
        if (this.touchInput[side]) {
          this.touchInput[side][act] = v;
        }
      };

      btn.addEventListener("pointerdown", e => {
        e.preventDefault();
        e.stopPropagation();
        activePid = e.pointerId;
        if (btn.setPointerCapture) {
          try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        }
        setVal(true);
      });

      const release = e => {
        if (activePid !== null && e.pointerId !== activePid) return;
        e.stopPropagation();
        activePid = null;
        setVal(false);
      };

      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointercancel", release);
    });
  },

  installSelfHooks() {
    if (this._hooksInstalled) return;
    this._hooksInstalled = true;

    if (typeof window.resetMatch === "function") {
      const origReset = window.resetMatch;
      window.resetMatch = function () {
        origReset.apply(this, arguments);
        window.HeroSystem.reset();
      };
    }

    if (typeof window.stepUnits === "function") {
      const origStepUnits = window.stepUnits;
      window.stepUnits = function () {
        const prevCounts = [0, 0];
        for (const u of units) {
          if (u.hp > 0) prevCounts[u.side]++;
        }
        origStepUnits.apply(this, arguments);
        const newCounts = [0, 0];
        for (const u of units) {
          if (u.hp > 0) newCounts[u.side]++;
        }
        if (newCounts[1] < prevCounts[1]) window.HeroSystem.addCharge(0, (prevCounts[1] - newCounts[1]) * 90);
        if (newCounts[0] < prevCounts[0]) window.HeroSystem.addCharge(1, (prevCounts[0] - newCounts[0]) * 90);
        window.HeroSystem.step();
      };
    }

    if (typeof window.updateHeldTurretKeys === "function") {
      const origTurretKeys = window.updateHeldTurretKeys;
      window.updateHeldTurretKeys = function () {
        const savedP1 = { angle: towers[0].angle, power: towers[0].power };
        const savedP2 = { angle: towers[1].angle, power: towers[1].power };
        origTurretKeys.apply(this, arguments);
        if (window.HeroSystem.isHeroActive(0)) {
          towers[0].angle = savedP1.angle;
          towers[0].power = savedP1.power;
        }
        if (window.HeroSystem.isHeroActive(1)) {
          towers[1].angle = savedP2.angle;
          towers[1].power = savedP2.power;
        }
      };
    }

    if (window.GameRenderer && typeof window.GameRenderer.render === "function") {
      const origRender = window.GameRenderer.render.bind(window.GameRenderer);
      window.GameRenderer.render = function (ctx) {
        origRender(ctx);
        window.HeroSystem.drawAll(ctx);
      };
    }

    window.addEventListener("keydown", e => {
      if (onStartScreen || aiVsAi) return;
      const k = e.key.toLowerCase();
      if (e.key === " " && this.isHeroActive(0)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.performAttack(0);
      } else if (!aiEnabled && k === "b") {
        this.summon(1);
      } else if (!aiEnabled && e.key === "Enter" && this.isHeroActive(1)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.performAttack(1);
      }
    }, true);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this.bindTouchControls());
    } else {
      this.bindTouchControls();
    }
  }
};

function triggerHeroMode(side) {
  window.HeroSystem.summon(side);
}

function updateHeroUI() {
  window.HeroSystem.updateUI();
}

window.HeroSystem.installSelfHooks();