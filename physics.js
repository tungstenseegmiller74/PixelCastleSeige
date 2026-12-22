const PhysicsEngine = {
  spawnFirePool(api, cx, cy, count) {
    for (let f = 0; f < count; f++) {
      const fx = Math.round(cx + (Math.random() * 6 - 3));
      const fy = Math.round(cy + (Math.random() * 6 - 3));
      if (api.inBounds(fx, fy) && api.grid[api.idx(fx, fy)] === api.EMPTY) {
        api.setCell(fx, fy, api.FIRE);
      }
    }
  },

  applyBlast(api, cx, cy, ammoCfg, attackerSide) {
    const isBoulder = ammoCfg.style === "boulder" || ammoCfg.blastR >= 5;
    const isFire = ammoCfg.fire || ammoCfg.style === "fire";
    api.SFX.impact(isBoulder);

    const scanR = ammoCfg.blastR || (isBoulder ? 5 : isFire ? 3 : 2);
    const enemyClan = api.getClan(api.sideClans[1 - attackerSide]);
    const wallArmor = (enemyClan && enemyClan.bonus && enemyClan.bonus.wallArmor) ? enemyClan.bonus.wallArmor : 1.0;

    for (let dy = -scanR; dy <= scanR; dy++) {
      for (let dx = -scanR; dx <= scanR; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > scanR * scanR) continue;
        const x = Math.round(cx + dx);
        const y = Math.round(cy + dy);
        if (!api.inBounds(x, y)) continue;
        const el = api.grid[api.idx(x, y)];

        if (el === api.DIRT || el === api.GRASS || el === api.BRIDGE || el === api.B_BACK || el === api.R_BACK || el === api.STONE_DARK) continue;

        if (el === api.B_STONE || el === api.R_STONE || el === api.MAP_STONE) {
          if (isBoulder) {
            if (d2 <= 10 && Math.random() < (0.85 / wallArmor)) api.setCell(x, y, api.EMPTY);
            else if (d2 <= 16 && Math.random() < (0.35 / wallArmor)) api.setCell(x, y, api.RUBBLE);
          } else {
            if (d2 <= 1 && Math.random() < (0.15 / wallArmor)) {
              api.setCell(x, y, api.EMPTY);
            }
          }
        } else if (el === api.B_WOOD || el === api.R_WOOD || el === api.B_ROOF || el === api.R_ROOF || el === api.TORCH) {
          if (isBoulder) {
            if (d2 <= 13 && Math.random() < 0.90) api.setCell(x, y, api.EMPTY);
            else if (d2 <= 18 && Math.random() < 0.45) api.setCell(x, y, api.RUBBLE);
          } else if (isFire) {
            if (d2 <= 7) api.setCell(x, y, api.EMPTY);
            else api.setCell(x, y, api.FIRE);
          } else {
            if (d2 <= 2 && Math.random() < 0.65) api.setCell(x, y, api.EMPTY);
          }
        }
      }
    }

    const fixtureReach = isBoulder ? 9 : isFire ? 7 : 4;
    for (const slot of api.castleSlots) {
      if (!slot.alive) continue;
      if (Math.abs(cx - slot.x) <= fixtureReach && Math.abs(cy - (slot.y - 7)) <= fixtureReach) {
        const slotDmg = Math.round((isBoulder ? 29 : isFire ? 24 : 9) / wallArmor);
        api.damageRoomSlot(slot, Math.max(1, slotDmg));
      }
    }

    if (isFire) {
      this.spawnFirePool(api, cx, cy, 6);
    }

    if (typeof ammoCfg.onImpact === "function") {
      ammoCfg.onImpact(api, cx, cy);
    }
  },

  stepWorld(api) {
    api.updated.fill(0);
    const c0Fire = (api.getClan(api.sideClans[0]).bonus || {}).fireSpreadChance || 0.032;
    const c1Fire = (api.getClan(api.sideClans[1]).bonus || {}).fireSpreadChance || 0.032;
    const spreadChance = Math.max(c0Fire, c1Fire);

    for (let y = api.H - 1; y >= 0; y--) {
      const ltr = (y + api.frameCount) % 2 === 0;
      for (let sx = 0; sx < api.W; sx++) {
        const x = ltr ? sx : api.W - 1 - sx;
        const i = api.idx(x, y);
        if (api.updated[i]) continue;
        const el = api.grid[i];
        if (el === api.EMPTY || el === api.DIRT || el === api.GRASS || el === api.BRIDGE || el === api.B_BACK || el === api.R_BACK || el === api.STONE_DARK || el === api.TORCH || el === api.MAP_STONE) continue;

        if (el === api.RUBBLE) {
          if (y + 1 < api.H && api.grid[api.idx(x, y + 1)] === api.EMPTY) {
            api.setCell(x, y + 1, api.RUBBLE);
            api.setCell(x, y, api.EMPTY);
            api.updated[api.idx(x, y + 1)] = 1;
          } else {
            const dir = Math.random() < 0.5 ? -1 : 1;
            if (y + 1 < api.H && api.inBounds(x + dir, y + 1) && api.grid[api.idx(x + dir, y + 1)] === api.EMPTY) {
              api.setCell(x + dir, y + 1, api.RUBBLE);
              api.setCell(x, y, api.EMPTY);
              api.updated[api.idx(x + dir, y + 1)] = 1;
            }
          }
        } else if (el === api.FIRE) {
          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
              const nx = x + ox;
              const ny = y + oy;
              if (!api.inBounds(nx, ny)) continue;
              const nEl = api.grid[api.idx(nx, ny)];
              if ((nEl === api.B_WOOD || nEl === api.R_WOOD || nEl === api.B_ROOF || nEl === api.R_ROOF) && Math.random() < spreadChance) {
                api.setCell(nx, ny, api.FIRE);
                api.updated[api.idx(nx, ny)] = 1;
              }
            }
          }
          if (Math.random() < 0.08) {
            api.setCell(x, y, Math.random() < 0.35 ? api.SMOKE : api.EMPTY);
            api.updated[i] = 1;
          } else if (y > 0 && api.grid[api.idx(x, y - 1)] === api.EMPTY && Math.random() < 0.28) {
            api.setCell(x, y - 1, api.FIRE);
            api.setCell(x, y, api.EMPTY);
            api.updated[api.idx(x, y - 1)] = 1;
          } else {
            const side = Math.random() < 0.5 ? -1 : 1;
            if (api.inBounds(x + side, y) && api.grid[api.idx(x + side, y)] === api.EMPTY && Math.random() < 0.25) {
              api.setCell(x + side, y, api.FIRE);
              api.setCell(x, y, api.EMPTY);
              api.updated[api.idx(x + side, y)] = 1;
            }
          }
        } else if (el === api.SMOKE) {
          if (Math.random() < 0.06 || y === 0) {
            api.setCell(x, y, api.EMPTY);
          } else {
            const drift = Math.floor(Math.random() * 3) - 1;
            if (api.inBounds(x + drift, y - 1) && api.grid[api.idx(x + drift, y - 1)] === api.EMPTY) {
              api.setCell(x + drift, y - 1, api.SMOKE);
              api.setCell(x, y, api.EMPTY);
              api.updated[api.idx(x + drift, y - 1)] = 1;
            } else {
              const side = Math.random() < 0.5 ? -1 : 1;
              if (api.inBounds(x + side, y) && api.grid[api.idx(x + side, y)] === api.EMPTY) {
                api.setCell(x + side, y, api.SMOKE);
                api.setCell(x, y, api.EMPTY);
                api.updated[api.idx(x + side, y)] = 1;
              }
            }
          }
        }
      }
    }
  }
};