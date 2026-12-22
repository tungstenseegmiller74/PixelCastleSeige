window.MAP_REGISTRY = {};
window.MAP_ORDER = [];

function registerMap(mapDef) {
  window.MAP_REGISTRY[mapDef.id] = mapDef;
  if (!window.MAP_ORDER.includes(mapDef.id)) {
    window.MAP_ORDER.push(mapDef.id);
  }
}

window.getMap = function(mapId) {
  return window.MAP_REGISTRY[mapId] || window.MAP_REGISTRY[window.MAP_ORDER[0]];
};

// 1. RIVER BRIDGE (True River Water Under Bridge + Grazing Sheep + Jumping Fish)
registerMap({
  id: "bridge",
  name: "River Bridge",
  hasRiver: true,
  liquidColor: [38, 145, 225],
  skyTheme: "day",
  build(api) {
    const { GROUND_Y, EMPTY, BRIDGE, MAP_STONE, STONE_DARK, B_WOOD, fillRect, setCell } = api;

    fillRect(171, GROUND_Y, 59, 2, EMPTY);
    fillRect(162, GROUND_Y - 1, 10, 2, MAP_STONE);
    fillRect(166, GROUND_Y - 2, 6, 1, MAP_STONE);
    fillRect(228, GROUND_Y - 1, 10, 2, MAP_STONE);
    fillRect(228, GROUND_Y - 2, 6, 1, MAP_STONE);

    fillRect(172, GROUND_Y - 2, 56, 2, BRIDGE);
    fillRect(182, GROUND_Y - 3, 36, 2, BRIDGE);
    fillRect(192, GROUND_Y - 4, 16, 2, BRIDGE);

    fillRect(172, GROUND_Y, 6, 1, STONE_DARK);
    fillRect(186, GROUND_Y - 1, 4, 2, STONE_DARK);
    fillRect(210, GROUND_Y - 1, 4, 2, STONE_DARK);
    fillRect(222, GROUND_Y, 6, 1, STONE_DARK);

    for (const bx of [174, 184, 195, 204, 215, 225]) {
      const lift = (bx >= 192 && bx <= 207) ? 5 : (bx >= 182 && bx <= 217) ? 4 : 3;
      setCell(bx, GROUND_Y - lift, B_WOOD);
    }
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const { GROUND_Y } = api;

    ctx.fillStyle = "#92400e";
    ctx.fillRect(174, GROUND_Y - 3, 11, 1);
    ctx.fillRect(184, GROUND_Y - 4, 12, 1);
    ctx.fillRect(195, GROUND_Y - 5, 10, 1);
    ctx.fillRect(204, GROUND_Y - 4, 12, 1);
    ctx.fillRect(215, GROUND_Y - 3, 11, 1);

    const sheepList = [
      { baseX: 132, dir: 1, phase: 0 },
      { baseX: 147, dir: -1, phase: 40 },
      { baseX: 254, dir: -1, phase: 20 },
      { baseX: 268, dir: 1, phase: 65 }
    ];
    for (const sh of sheepList) {
      const walk = Math.round(Math.sin((fc + sh.phase) * 0.025) * 4);
      const sx = sh.baseX + walk;
      const grazing = ((fc + sh.phase) % 90) < 35;
      const headY = grazing ? GROUND_Y - 2 : GROUND_Y - 4;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(sx - 2, GROUND_Y - 2, 1, 2);
      ctx.fillRect(sx + 2, GROUND_Y - 2, 1, 2);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(sx - 3, GROUND_Y - 5, 7, 3);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(sx - 2, GROUND_Y - 6, 5, 1);
      ctx.fillStyle = "#334155";
      ctx.fillRect(sh.dir === 1 ? sx + 3 : sx - 4, headY, 2, 2);
    }

    const wave = (fc >> 3) % 2;
    ctx.fillStyle = "#78350f";
    ctx.fillRect(164, GROUND_Y - 11, 1, 9);
    ctx.fillRect(235, GROUND_Y - 11, 1, 9);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(165, GROUND_Y - 11 + wave, 4, 3);
    ctx.fillStyle = "#f87171";
    ctx.fillRect(231, GROUND_Y - 11 + (1 - wave), 4, 3);

    const fishCycle = fc % 180;
    if (fishCycle < 36) {
      const t = fishCycle / 36;
      const fx = Math.round(176 + t * 14);
      const fy = Math.round(GROUND_Y + 1 - Math.sin(t * Math.PI) * 8);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(fx, fy, 3, 2);
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(fx + 1, fy, 1, 1);
    }
    ctx.fillStyle = "rgba(224, 242, 254, 0.75)";
    const rx = 175 + ((Math.floor(fc * 0.25)) % 44);
    ctx.fillRect(rx, GROUND_Y + 1, 5, 1);
  }
});

// 2. KING'S HILL (Indestructible Sword Stone + High-Damage Excalibur King!)
registerMap({
  id: "hill",
  name: "King's Hill",
  hasRiver: false,
  skyTheme: "day",
  build(api) {
    const { GROUND_Y, DIRT, GRASS, MAP_STONE, STONE_DARK, fillRect, setCell } = api;
    for (let x = 126; x <= 274; x++) {
      const t = (x - 200) / 74;
      const h = Math.round(20 * Math.cos(t * (Math.PI / 2)));
      if (h > 0) {
        fillRect(x, GROUND_Y - h, 1, h, DIRT);
        fillRect(x, GROUND_Y - h, 1, 2, GRASS);
      }
    }
    const peakY = GROUND_Y - 20;

    fillRect(191, peakY - 3, 19, 3, STONE_DARK);
    fillRect(193, peakY - 7, 15, 4, MAP_STONE);
    fillRect(195, peakY - 10, 11, 3, MAP_STONE);
    fillRect(197, peakY - 12, 7, 2, STONE_DARK);
    setCell(194, peakY - 8, STONE_DARK);
    setCell(206, peakY - 8, STONE_DARK);

    window._excaliburClaimed = false;
  },
  onTick(api) {
    const { GROUND_Y, MAP_STONE, STONE_DARK, fillRect, setCell, units, addPuff, SFX } = api;
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const peakY = GROUND_Y - 20;

    // Keep the Sword Stone 100% indestructible against boulders, bombs, and fire
    fillRect(191, peakY - 3, 19, 3, STONE_DARK);
    fillRect(193, peakY - 7, 15, 4, MAP_STONE);
    fillRect(195, peakY - 10, 11, 3, MAP_STONE);
    fillRect(197, peakY - 12, 7, 2, STONE_DARK);
    setCell(194, peakY - 8, STONE_DARK);
    setCell(206, peakY - 8, STONE_DARK);

    let activeKing = null;
    for (const u of units) {
      if (u.isKing && u.hp > 0) {
        activeKing = u;
        break;
      }
    }
    if (!activeKing) window._excaliburClaimed = false;

    if (!window._excaliburClaimed) {
      for (const u of units) {
        if (u.hp <= 0 || u.isKing) continue;
        if (Math.abs(u.x - 200) <= 5) {
          if (!u._testedExcalibur) {
            u._testedExcalibur = true;
            if (Math.random() < 0.18) {
              window._excaliburClaimed = true;
              u.isKing = true;
              u.maxHp = (u.maxHp || 40) + 380;
              u.hp = u.maxHp;
              u.dmg = (u.dmg || 10) + 48;
              u.hitFlash = 14;

              SFX.impact(true);
              for (let k = 0; k < 14; k++) {
                addPuff(u.x + (Math.random() - 0.5) * 14, u.y - 6 - Math.random() * 12, k % 2 === 0 ? "#fef08a" : "#38bdf8");
              }
              break;
            }
          }
        } else if (Math.abs(u.x - 200) > 14) {
          u._testedExcalibur = false;
        }
      }
    } else if (activeKing && fc % 10 === 0) {
      addPuff(activeKing.x + (Math.random() - 0.5) * 8, activeKing.y - 12, "#fef08a");
    }
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const { GROUND_Y } = api;
    const peakY = GROUND_Y - 20;
    const rockTop = peakY - 12;

    function hillSurfaceY(x) {
      if (x < 126 || x > 274) return GROUND_Y;
      const t = (x - 200) / 74;
      return GROUND_Y - Math.round(20 * Math.cos(t * (Math.PI / 2)));
    }

    const graves = [
      { x: 144, type: "cross" },
      { x: 158, type: "tomb" },
      { x: 173, type: "headstone" },
      { x: 227, type: "headstone" },
      { x: 242, type: "tomb" },
      { x: 256, type: "cross" }
    ];
    for (const g of graves) {
      const gy = hillSurfaceY(g.x);
      if (g.type === "tomb") {
        ctx.fillStyle = "#475569";
        ctx.fillRect(g.x - 4, gy - 3, 9, 3);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(g.x - 3, gy - 6, 7, 3);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(g.x - 2, gy - 8, 5, 2);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(g.x, gy - 7, 1, 3);
      } else if (g.type === "cross") {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(g.x - 2, gy - 2, 5, 2);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(g.x, gy - 9, 1, 7);
        ctx.fillRect(g.x - 2, gy - 7, 5, 1);
      } else {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(g.x - 2, gy - 5, 4, 5);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(g.x - 1, gy - 6, 2, 1);
      }
    }

    if (!window._excaliburClaimed) {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(199, rockTop - 7, 3, 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(200, rockTop - 7, 1, 7);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(196, rockTop - 8, 9, 2);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(197, rockTop - 8, 7, 1);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(200, rockTop - 11, 1, 3);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(199, rockTop - 13, 3, 2);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(200, rockTop - 12, 1, 1);

      const phase = (fc >> 3) % 4;
      ctx.fillStyle = "#fef08a";
      if (phase === 0) ctx.fillRect(195, rockTop - 11, 1, 1);
      if (phase === 1) ctx.fillRect(205, rockTop - 9, 1, 1);
      if (phase === 2) ctx.fillRect(196, rockTop - 5, 1, 1);
      if (phase === 3) ctx.fillRect(204, rockTop - 13, 1, 1);
    }
  }
});

// 3. SUNKEN RUINS (Sprawling Ruined Keep, Broken Colonnades, Waterfalls & Vines)
registerMap({
  id: "ruins",
  name: "Sunken Ruins",
  hasRiver: true,
  liquidColor: [38, 145, 225],
  skyTheme: "day",
  build(api) {
    const { GROUND_Y, EMPTY, BRIDGE, MAP_STONE, STONE_DARK, B_WOOD, B_ROOF, fillRect, setCell } = api;

    fillRect(171, GROUND_Y, 59, 2, EMPTY);
    fillRect(166, GROUND_Y - 3, 6, 4, MAP_STONE);
    fillRect(228, GROUND_Y - 3, 6, 4, MAP_STONE);
    fillRect(172, GROUND_Y - 1, 56, 2, BRIDGE);

    fillRect(146, GROUND_Y - 14, 5, 14, MAP_STONE);
    fillRect(145, GROUND_Y - 16, 7, 2, STONE_DARK);
    fillRect(156, GROUND_Y - 9, 4, 9, STONE_DARK);
    fillRect(160, GROUND_Y - 5, 6, 5, MAP_STONE);

    fillRect(249, GROUND_Y - 14, 5, 14, MAP_STONE);
    fillRect(248, GROUND_Y - 16, 7, 2, STONE_DARK);
    fillRect(240, GROUND_Y - 9, 4, 9, STONE_DARK);
    fillRect(234, GROUND_Y - 5, 6, 5, MAP_STONE);

    fillRect(180, GROUND_Y - 28, 40, 27, STONE_DARK);
    fillRect(178, GROUND_Y - 36, 8, 35, MAP_STONE);
    fillRect(186, GROUND_Y - 31, 7, 13, MAP_STONE);
    fillRect(178, GROUND_Y - 38, 3, 2, MAP_STONE);
    fillRect(183, GROUND_Y - 37, 3, 1, MAP_STONE);
    fillRect(181, GROUND_Y - 30, 2, 6, STONE_DARK);
    fillRect(178, GROUND_Y - 40, 6, 2, B_ROOF);
    fillRect(179, GROUND_Y - 42, 4, 2, B_ROOF);
    setCell(180, GROUND_Y - 43, B_ROOF);

    fillRect(186, GROUND_Y - 19, 15, 2, B_WOOD);
    fillRect(205, GROUND_Y - 19, 9, 2, B_WOOD);

    fillRect(214, GROUND_Y - 30, 8, 29, MAP_STONE);
    fillRect(207, GROUND_Y - 25, 7, 6, MAP_STONE);
    fillRect(215, GROUND_Y - 32, 3, 2, MAP_STONE);
    fillRect(217, GROUND_Y - 25, 2, 6, STONE_DARK);
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const { GROUND_Y } = api;

    ctx.fillStyle = "rgba(125, 211, 252, 0.7)";
    ctx.fillRect(199, GROUND_Y - 17, 3, 18);
    ctx.fillStyle = "#e0f2fe";
    const wy = GROUND_Y - 17 + (fc % 16);
    ctx.fillRect(200, wy, 1, 3);
    ctx.fillRect(198, GROUND_Y, 5, 1);

    ctx.fillStyle = "#16a34a";
    ctx.fillRect(147, GROUND_Y - 14, 1, 5);
    ctx.fillRect(251, GROUND_Y - 14, 1, 6);
    ctx.fillRect(179, GROUND_Y - 36, 5, 2);
    ctx.fillRect(187, GROUND_Y - 31, 1, 7);
    ctx.fillRect(191, GROUND_Y - 31, 1, 5);
    ctx.fillRect(208, GROUND_Y - 25, 1, 6);
    ctx.fillRect(215, GROUND_Y - 30, 6, 2);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(161, GROUND_Y - 6, 4, 1);
    ctx.fillRect(235, GROUND_Y - 6, 4, 1);
  }
});

// 4. SUNSPIRE COLONNADE (Greek Temple + Soaring Golden Pegasus + Sacred Olive Trees!)
registerMap({
  id: "pillars",
  name: "Sunspire Colonnade",
  hasRiver: true,
  liquidColor: [38, 145, 225],
  skyTheme: "day",
  build(api) {
    const { GROUND_Y, EMPTY, BRIDGE, MAP_STONE, STONE_DARK, fillRect } = api;

    fillRect(171, GROUND_Y, 59, 2, EMPTY);
    fillRect(166, GROUND_Y - 2, 6, 3, MAP_STONE);
    fillRect(228, GROUND_Y - 2, 6, 3, MAP_STONE);
    fillRect(172, GROUND_Y - 1, 56, 2, BRIDGE);

    const cols = [154, 168, 182, 214, 228, 242];
    for (const cx of cols) {
      fillRect(cx - 1, GROUND_Y - 2, 6, 2, STONE_DARK);
      fillRect(cx, GROUND_Y - 24, 4, 22, MAP_STONE);
      fillRect(cx + 1, GROUND_Y - 22, 1, 18, STONE_DARK);
      fillRect(cx - 1, GROUND_Y - 26, 6, 2, STONE_DARK);
    }

    fillRect(150, GROUND_Y - 29, 100, 3, MAP_STONE);
    fillRect(150, GROUND_Y - 27, 100, 1, STONE_DARK);
    fillRect(158, GROUND_Y - 31, 84, 2, MAP_STONE);
    fillRect(168, GROUND_Y - 33, 64, 2, MAP_STONE);
    fillRect(178, GROUND_Y - 35, 44, 2, MAP_STONE);
    fillRect(188, GROUND_Y - 37, 24, 2, MAP_STONE);
    fillRect(196, GROUND_Y - 39, 8, 2, STONE_DARK);
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const { GROUND_Y } = api;
    const flicker = (fc >> 2) % 2 === 0;

    for (const ox of [136, 262]) {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(ox, GROUND_Y - 12, 2, 12);
      ctx.fillStyle = "#4d7c0f";
      ctx.fillRect(ox - 5, GROUND_Y - 17, 12, 5);
      ctx.fillStyle = "#84cc16";
      ctx.fillRect(ox - 3, GROUND_Y - 19, 8, 3);
    }

    ctx.fillStyle = "#facc15";
    ctx.fillRect(198, GROUND_Y - 35, 4, 3);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(161, GROUND_Y - 26, 3, 6);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(236, GROUND_Y - 26, 3, 6);

    for (const bx of [151, 247]) {
      ctx.fillStyle = "#f97316";
      ctx.fillRect(bx, GROUND_Y - 31, 2, 2);
      ctx.fillStyle = flicker ? "#fef08a" : "#facc15";
      ctx.fillRect(bx, GROUND_Y - 32, 1, 2);
    }

    const px = Math.round(200 + Math.sin(fc * 0.018) * 58);
    const py = Math.round(36 + Math.cos(fc * 0.036) * 4);
    const wingUp = (fc >> 3) % 2 === 0;
    const dir = Math.cos(fc * 0.018) >= 0 ? 1 : -1;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 3, py, 6, 3);
    ctx.fillRect(dir === 1 ? px + 2 : px - 4, py - 3, 2, 3);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(px - 1, wingUp ? py - 4 : py + 1, 3, 3);
    ctx.fillRect(dir === 1 ? px - 5 : px + 3, py, 2, 2);
  }
});
// 5. DRAGON'S CALDERA (Magma River + Obsidian Dragon-Fangs + Fire Geysers)
registerMap({
  id: "volcano",
  name: "Dragon's Caldera",
  hasRiver: true,
  liquidColor: [249, 115, 22],
  skyTheme: "volcano",
  build(api) {
    const { GROUND_Y, EMPTY, MAP_STONE, STONE_DARK, fillRect, setCell } = api;
    fillRect(171, GROUND_Y, 59, 2, EMPTY);
    fillRect(166, GROUND_Y - 2, 4, 3, STONE_DARK);
    fillRect(230, GROUND_Y - 2, 4, 3, STONE_DARK);
    fillRect(170, GROUND_Y - 1, 60, 2, MAP_STONE);
    fillRect(170, GROUND_Y + 1, 60, 1, STONE_DARK);

    const vents = [152, 232];
    for (const vx of vents) {
      fillRect(vx, GROUND_Y - 10, 16, 10, STONE_DARK);
      fillRect(vx + 2, GROUND_Y - 16, 12, 6, MAP_STONE);
      fillRect(vx + 4, GROUND_Y - 21, 8, 5, STONE_DARK);
      fillRect(vx + 6, GROUND_Y - 24, 4, 3, MAP_STONE);
      setCell(vx + 7, GROUND_Y - 25, STONE_DARK);
    }
  },
  onTick(api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    if (fc % 6 === 0) {
      const ex = 172 + Math.random() * 56;
      api.addPuff(ex, api.GROUND_Y - 2, Math.random() < 0.5 ? "#f97316" : "#fde047");
    }
    if (fc % 270 === 120) {
      const ventX = Math.random() < 0.5 ? 160 : 240;
      api.SFX.impact(true);
      for (let k = 0; k < 5; k++) {
        api.projectiles.push({
          side: -1,
          ammo: 1,
          ammoCfg: { style: "fire", fire: true, blastR: 3 },
          fromUnit: true,
          burnDuration: 90,
          rangedStyle: "fire",
          x: ventX,
          y: api.GROUND_Y - 25,
          vx: (Math.random() - 0.5) * 3.6,
          vy: -3.8 - Math.random() * 1.8,
          dmg: 14,
          radius: 0,
          grace: 0
        });
      }
    }
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    ctx.fillStyle = (fc >> 3) % 2 === 0 ? "#f97316" : "#facc15";
    ctx.fillRect(159, api.GROUND_Y - 25, 2, 2);
    ctx.fillRect(239, api.GROUND_Y - 25, 2, 2);
  }
});

// 6. FROSTPEAK GLACIER (Full Bridge Fence + Snowmen + Snow Ground + Flying Santa Sleigh!)
registerMap({
  id: "glacier",
  name: "Frostpeak Glacier",
  hasRiver: true,
  liquidColor: [186, 230, 253],
  skyTheme: "arctic",
  build(api) {
    const { GROUND_Y, EMPTY, BRIDGE, STONE_DARK, B_WOOD, fillRect, setCell } = api;

    fillRect(171, GROUND_Y, 59, 2, EMPTY);
    fillRect(168, GROUND_Y - 1, 64, 2, BRIDGE);
    fillRect(168, GROUND_Y + 1, 64, 1, STONE_DARK);

    for (let fx = 166; fx <= 234; fx += 8) {
      fillRect(fx, GROUND_Y - 6, 1, 5, B_WOOD);
      setCell(fx, GROUND_Y - 7, STONE_DARK);
    }
  },
  onTick(api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    for (const u of api.units) {
      if (u.x >= 168 && u.x <= 232) {
        const dir = (u.carryingFlag || u.returningHome) ? (u.side === 0 ? -1 : 1) : (u.side === 0 ? 1 : -1);
        u.x += dir * 0.16;
        if (fc % 8 === 0) api.addPuff(u.x, u.y - 1, "#e0f2fe");
      }
    }
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const { W, GROUND_Y } = api;

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(80, GROUND_Y - 1, 86, 2);
    ctx.fillRect(234, GROUND_Y - 1, W - 314, 2);
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(80, GROUND_Y + 1, 86, 1);
    ctx.fillRect(234, GROUND_Y + 1, W - 314, 1);

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(168, GROUND_Y - 2, 64, 1);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(166, GROUND_Y - 5, 69, 1);
    ctx.fillRect(166, GROUND_Y - 3, 69, 1);

    for (const sx of [152, 247]) {
      const faceDir = sx < 200 ? 1 : -1;
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(sx - 3, GROUND_Y - 5, 7, 4);
      ctx.fillRect(sx - 2, GROUND_Y - 9, 5, 4);
      ctx.fillRect(sx - 2, GROUND_Y - 12, 5, 3);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(sx - 5, GROUND_Y - 8, 2, 1);
      ctx.fillRect(sx + 4, GROUND_Y - 8, 2, 1);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(sx, GROUND_Y - 8, 1, 1);
      ctx.fillRect(sx, GROUND_Y - 6, 1, 1);
      ctx.fillRect(sx + faceDir, GROUND_Y - 11, 1, 1);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(sx + faceDir * 2, GROUND_Y - 10, 2, 1);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(sx - 3, GROUND_Y - 13, 7, 1);
      ctx.fillRect(sx - 2, GROUND_Y - 16, 5, 3);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(sx - 2, GROUND_Y - 14, 5, 1);
    }

    const santaPeriod = 640;
    const santaFrame = fc % santaPeriod;
    if (santaFrame < 260) {
      const sx = Math.round(-30 + (santaFrame / 260) * (W + 70));
      const sy = Math.round(24 + Math.sin(santaFrame * 0.06) * 3);

      ctx.fillStyle = "#92400e";
      ctx.fillRect(sx + 16, sy + 1, 4, 2);
      ctx.fillRect(sx + 19, sy - 1, 2, 2);
      ctx.fillRect(sx + 23, sy + 1, 4, 2);
      ctx.fillRect(sx + 26, sy - 1, 2, 2);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(sx + 28, sy - 1, 1, 1);

      ctx.fillStyle = "#facc15";
      ctx.fillRect(sx + 10, sy + 1, 13, 1);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(sx + 2, sy + 1, 8, 3);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(sx + 1, sy + 4, 10, 1);

      ctx.fillStyle = "#ef4444";
      ctx.fillRect(sx + 5, sy - 2, 3, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx + 7, sy - 1, 1, 2);
      ctx.fillRect(sx + 4, sy - 3, 2, 1);
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    for (let s = 0; s < 48; s++) {
      const hashX = ((s * 83 + Math.floor(Math.sin(s * 27.1) * 1200)) % 1000 + 1000) % 1000;
      const sway = Math.sin(fc * 0.03 + s * 1.9) * 7;
      const fallSpeed = 0.4 + (s % 5) * 0.16;
      const rx = Math.round(((hashX + sway) % W + W) % W);
      const ry = Math.round((s * 31 + fc * fallSpeed) % (GROUND_Y - 1));
      ctx.fillRect(rx, ry, 1, 1);
    }
  }
});

// 7. STORMWATCH CITADEL (High-Damage Surprise Lightning + Pixel-Exact Rain + Dual Gates!)
registerMap({
  id: "storm",
  name: "Stormwatch Citadel",
  hasRiver: false,
  skyTheme: "storm",
  build(api) {
    const { GROUND_Y, DIRT, GRASS, MAP_STONE, STONE_DARK, fillRect, drawCrenellations, gates } = api;

    for (let x = 144; x <= 256; x++) {
      let h = 10;
      if (x < 178) {
        const t = (178 - x) / 34;
        h = Math.round(10 * Math.cos(t * (Math.PI / 2)));
      } else if (x > 222) {
        const t = (x - 222) / 34;
        h = Math.round(10 * Math.cos(t * (Math.PI / 2)));
      }
      if (h > 0) {
        fillRect(x, GROUND_Y - h, 1, h, DIRT);
        fillRect(x, GROUND_Y - h, 1, 2, GRASS);
      }
    }

    const baseY = GROUND_Y - 10;
    fillRect(184, baseY - 19, 33, 19, STONE_DARK);
    fillRect(183, baseY - 38, 35, 20, MAP_STONE);
    fillRect(183, baseY - 19, 35, 1, STONE_DARK);
    fillRect(183, baseY - 38, 35, 1, STONE_DARK);
    drawCrenellations(183, baseY - 39, 35, MAP_STONE);

    fillRect(190, baseY - 52, 21, 14, MAP_STONE);
    fillRect(190, baseY - 39, 21, 1, STONE_DARK);
    fillRect(190, baseY - 52, 21, 1, STONE_DARK);
    drawCrenellations(189, baseY - 53, 23, MAP_STONE);

    fillRect(196, baseY - 62, 9, 10, MAP_STONE);
    fillRect(196, baseY - 53, 9, 1, STONE_DARK);
    drawCrenellations(195, baseY - 63, 11, MAP_STONE);

    fillRect(188, baseY - 33, 2, 6, STONE_DARK);
    fillRect(199, baseY - 33, 3, 6, STONE_DARK);
    fillRect(211, baseY - 33, 2, 6, STONE_DARK);
    fillRect(194, baseY - 47, 2, 5, STONE_DARK);
    fillRect(205, baseY - 47, 2, 5, STONE_DARK);
    fillRect(199, baseY - 59, 3, 4, STONE_DARK);

    while (gates.length > 2) gates.pop();
    gates.push({ side: -1, x: 185, y: baseY, hp: 360, maxHp: 360, hitFlash: 0 });
    gates.push({ side: -1, x: 215, y: baseY, hp: 360, maxHp: 360, hitFlash: 0 });

    window._stormState = { nextStrike: 110, flashTimer: 0, strikeX: 200, strikeY: baseY };
  },
  onTick(api) {
    const { W, GROUND_Y, EMPTY, grid, gates, units, projectiles, addPuff, SFX } = api;
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    if (!window._stormState) {
      window._stormState = { nextStrike: fc + 110, flashTimer: 0, strikeX: 200, strikeY: GROUND_Y - 10 };
    }
    const st = window._stormState;

    if (fc >= st.nextStrike) {
      const sx = 16 + Math.round(Math.random() * (W - 32));
      let sy = GROUND_Y;
      for (let y = 20; y <= GROUND_Y; y++) {
        if (grid[y * W + sx] !== EMPTY) { sy = y; break; }
      }

      st.strikeX = sx;
      st.strikeY = sy;
      st.flashTimer = 12;
      st.nextStrike = fc + 135 + Math.round(Math.random() * 135);

      SFX.impact(true);
      if (SFX.thunder) SFX.thunder();
      addPuff(sx, sy - 4, "#fef08a");
      addPuff(sx - 5, sy - 2, "#38bdf8");
      addPuff(sx + 5, sy - 2, "#38bdf8");

      if (typeof api.explode === "function") api.explode(sx, sy, 6.5, 65, -1);
      if (typeof api.spawnFirePool === "function") api.spawnFirePool(sx, sy - 1, 6);

      for (const u of units) {
        if (u.hp > 0 && Math.abs(u.x - sx) <= 24) {
          u.hp -= 55;
          u.hitFlash = 10;
          addPuff(u.x, u.y - 8, "#38bdf8");
        }
      }
    }

    for (let gi = 2; gi < gates.length; gi++) {
      const g = gates[gi];
      if (!g || g.hp <= 0) continue;

      for (let pi = projectiles.length - 1; pi >= 0; pi--) {
        const p = projectiles[pi];
        const prevX = p.x - p.vx;
        const minX = Math.min(prevX, p.x) - 2;
        const maxX = Math.max(prevX, p.x) + 2;

        if (g.x >= minX && g.x <= maxX && p.y >= g.y - 20 && p.y <= g.y + 1) {
          const pStyle = (p.ammoCfg && p.ammoCfg.style) || p.rangedStyle || "bolt";
          const isHeavy = pStyle === "boulder" || pStyle === "fire_boulder";
          const dmgMult = isHeavy ? 1.0 : 0.35;
          g.hp = Math.max(0, g.hp - Math.max(2, Math.round((p.dmg || 10) * dmgMult)));
          g.hitFlash = 4;
          addPuff(g.x, p.y, "#fef08a");
          SFX.impact(isHeavy);
          projectiles.splice(pi, 1);
        }
      }

      for (const u of units) {
        if (u.hp <= 0) continue;
        const dir = (u.carryingFlag || u.returningHome) ? (u.side === 0 ? -1 : 1) : (u.side === 0 ? 1 : -1);
        const dist = (g.x - u.x) * dir;
        if (dist > 0 && dist <= 7) {
          u.x = g.x - dir * 7;
          if (fc % 22 === 0) {
            u.swingTimer = u.swingMax || 10;
            g.hp = Math.max(0, g.hp - (u.dmg || 8));
            g.hitFlash = 4;
            addPuff(g.x, g.y - 8, "#fbbf24");
            SFX.impact(false);
          }
        }
      }
    }
  },
  drawOverlay(ctx, api) {
    const { W, GROUND_Y, EMPTY, grid } = api;
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const baseY = GROUND_Y - 10;

    for (let gi = 2; gi < api.gates.length; gi++) {
      window.GameRenderer.drawBendingGate(ctx, api.gates[gi]);
    }

    const flicker = (fc >> 2) % 2 === 0;
    ctx.fillStyle = "#f97316";
    ctx.fillRect(199, baseY - 65, 3, 2);
    ctx.fillStyle = flicker ? "#fef08a" : "#facc15";
    ctx.fillRect(200, baseY - 66, 1, 2);

    ctx.fillStyle = "rgba(186, 230, 253, 0.5)";
    for (let r = 0; r < 115; r++) {
      const hashX = ((r * 73 + Math.floor(Math.sin(r * 19.3) * 1000)) % 1000 + 1000) % 1000;
      const speed = 3.2 + (r % 5) * 0.45;
      const windDrift = 1.6 + (r % 3) * 0.35;
      const rx = Math.round(((hashX - fc * windDrift) % W + W) % W);
      const ry = Math.round((r * 29 + fc * speed) % GROUND_Y);
      const maxLen = 2 + (r % 4);

      if (rx >= 4 && rx <= 56 && ry >= GROUND_Y - 68) continue;
      if (rx >= W - 56 && rx <= W - 4 && ry >= GROUND_Y - 68) continue;
      if (rx >= 184 && rx <= 216 && ry >= baseY - 19) continue;

      let drawLen = 0;
      for (let dy = 0; dy < maxLen; dy++) {
        const cy = ry + dy;
        if (cy >= GROUND_Y || grid[cy * W + rx] !== EMPTY) break;
        drawLen++;
      }
      if (drawLen > 0) ctx.fillRect(rx, ry, 1, drawLen);
    }

    const st = window._stormState;
    if (st && st.flashTimer > 0) {
      st.flashTimer--;
      const lx = st.strikeX;
      const ly = st.strikeY;

      ctx.fillStyle = "rgba(254, 249, 195, 0.28)";
      ctx.fillRect(0, 0, W, GROUND_Y);

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx - 8, 0);
      ctx.lineTo(lx + 6, Math.round(ly * 0.35));
      ctx.lineTo(lx - 7, Math.round(ly * 0.7));
      ctx.lineTo(lx, ly);
      ctx.stroke();

      ctx.strokeStyle = "#fef9c3";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx - 8, 0);
      ctx.lineTo(lx + 6, Math.round(ly * 0.35));
      ctx.lineTo(lx - 7, Math.round(ly * 0.7));
      ctx.lineTo(lx, ly);
      ctx.stroke();
    }
  }
});

// 8. SUNSET OASIS (Distant Background Pyramid + Randomized Cacti + Mini Sandcastles!)
registerMap({
  id: "oasis",
  name: "Sunset Oasis",
  hasRiver: true,
  liquidColor: [14, 165, 233],
  skyTheme: "sunset",
  build(api) {
    const { GROUND_Y, EMPTY, BRIDGE, MAP_STONE, STONE_DARK, B_WOOD, fillRect, setCell } = api;
    fillRect(171, GROUND_Y, 59, 2, EMPTY);
    fillRect(168, GROUND_Y - 2, 4, 3, MAP_STONE);
    fillRect(228, GROUND_Y - 2, 4, 3, MAP_STONE);
    fillRect(172, GROUND_Y - 1, 56, 2, BRIDGE);
    fillRect(174, GROUND_Y + 1, 52, 1, STONE_DARK);

    // Left Detailed Sandcastle (x = 144)
    fillRect(144, GROUND_Y - 6, 15, 6, B_WOOD);
    fillRect(145, GROUND_Y - 10, 4, 4, B_WOOD);
    fillRect(154, GROUND_Y - 10, 4, 4, B_WOOD);
    fillRect(149, GROUND_Y - 13, 5, 7, B_WOOD);
    setCell(145, GROUND_Y - 11, B_WOOD);
    setCell(148, GROUND_Y - 11, B_WOOD);
    setCell(154, GROUND_Y - 11, B_WOOD);
    setCell(157, GROUND_Y - 11, B_WOOD);
    fillRect(151, GROUND_Y - 4, 2, 4, STONE_DARK);

    // Right Smaller Sandcastle Mound (x = 247)
    fillRect(247, GROUND_Y - 4, 11, 4, B_WOOD);
    fillRect(249, GROUND_Y - 8, 7, 4, B_WOOD);
    setCell(249, GROUND_Y - 9, B_WOOD);
    setCell(252, GROUND_Y - 9, B_WOOD);
    setCell(255, GROUND_Y - 9, B_WOOD);
  },
  onTick(api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const wind = Math.sin(fc * 0.015) * 0.014;
    for (const p of api.projectiles) {
      if (!p.fromUnit) p.vx += wind;
    }
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const { GROUND_Y } = api;

    ctx.fillStyle = "rgba(180, 83, 9, 0.32)";
    for (let row = 0; row < 28; row++) {
      const w = (row + 1) * 2 + 4;
      ctx.fillRect(220 - Math.floor(w / 2), 82 + row, w, 1);
    }
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    for (let row = 0; row < 28; row++) {
      const w = row + 2;
      ctx.fillRect(220 - w, 82 + row, w, 1);
    }

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(151, GROUND_Y - 17, 1, 4);
    ctx.fillRect(252, GROUND_Y - 12, 1, 4);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(152, GROUND_Y - 17, 3, 2);
    ctx.fillStyle = "#f87171";
    ctx.fillRect(249, GROUND_Y - 12, 3, 2);

    const cacti = [
      { x: 118, h: 16, armL: true, armR: true },
      { x: 135, h: 9,  armL: false, armR: true },
      { x: 237, h: 13, armL: true, armR: false },
      { x: 266, h: 17, armL: true, armR: true },
      { x: 281, h: 10, armL: true, armR: false }
    ];
    for (const c of cacti) {
      ctx.fillStyle = "#15803d";
      ctx.fillRect(c.x, GROUND_Y - c.h, 2, c.h);
      if (c.armL) {
        ctx.fillRect(c.x - 3, GROUND_Y - Math.round(c.h * 0.65), 3, 2);
        ctx.fillRect(c.x - 3, GROUND_Y - Math.round(c.h * 0.65) - 3, 2, 3);
      }
      if (c.armR) {
        ctx.fillRect(c.x + 2, GROUND_Y - Math.round(c.h * 0.5), 3, 2);
        ctx.fillRect(c.x + 3, GROUND_Y - Math.round(c.h * 0.5) - 3, 2, 3);
      }
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(c.x, GROUND_Y - c.h - 1, 2, 1);
    }

    const palms = [
      { x: 164, h: 18 },
      { x: 232, h: 14 },
      { x: 241, h: 19 }
    ];
    for (const p of palms) {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(p.x, GROUND_Y - p.h, 2, p.h);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(p.x - 5, GROUND_Y - p.h - 2, 12, 2);
      ctx.fillRect(p.x - 3, GROUND_Y - p.h - 4, 8, 2);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(p.x - 2, GROUND_Y - p.h - 3, 6, 1);
    }

    const windDir = Math.sin(fc * 0.015);
    ctx.fillStyle = "rgba(253, 224, 71, 0.55)";
    for (let d = 0; d < 12; d++) {
      const sx = ((d * 41 + fc * windDir * 2.2) % api.W + api.W) % api.W;
      const sy = 50 + (d * 9) % 80;
      ctx.fillRect(Math.round(sx), Math.round(sy), 2, 1);
    }
  }
});

// 9. SHADOWFEN SWAMP (Round Crescent Moon + Star Constellations + Mossy Willows & Shrine!)
registerMap({
  id: "swamp",
  name: "Shadowfen Swamp",
  hasRiver: true,
  liquidColor: [22, 163, 74],
  skyTheme: "night",
  build(api) {
    const { GROUND_Y, EMPTY, BRIDGE, MAP_STONE, STONE_DARK, B_WOOD, fillRect, setCell } = api;

    fillRect(171, GROUND_Y, 59, 2, EMPTY);
    fillRect(166, GROUND_Y - 2, 4, 3, STONE_DARK);
    fillRect(230, GROUND_Y - 2, 4, 3, STONE_DARK);
    fillRect(170, GROUND_Y - 1, 60, 2, BRIDGE);
    fillRect(170, GROUND_Y + 1, 60, 1, STONE_DARK);

    setCell(173, GROUND_Y - 2, B_WOOD);
    setCell(173, GROUND_Y - 3, B_WOOD);
    setCell(226, GROUND_Y - 2, B_WOOD);
    setCell(226, GROUND_Y - 3, B_WOOD);

    fillRect(192, GROUND_Y - 3, 16, 2, STONE_DARK);
    fillRect(194, GROUND_Y - 17, 12, 14, MAP_STONE);
    fillRect(196, GROUND_Y - 22, 8, 5, MAP_STONE);
    fillRect(198, GROUND_Y - 25, 4, 3, STONE_DARK);
    setCell(199, GROUND_Y - 26, MAP_STONE);
    setCell(200, GROUND_Y - 26, MAP_STONE);

    fillRect(142, GROUND_Y - 12, 6, 12, STONE_DARK);
    fillRect(143, GROUND_Y - 15, 4, 3, MAP_STONE);
    fillRect(252, GROUND_Y - 12, 6, 12, STONE_DARK);
    fillRect(253, GROUND_Y - 15, 4, 3, MAP_STONE);
  },
  onTick(api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    if (fc % 25 === 0) {
      for (const u of api.units) {
        if (Math.abs(u.x - 200) <= 24 && u.hp < u.maxHp) {
          u.hp = Math.min(u.maxHp, u.hp + 5);
          api.addPuff(u.x, u.y - 10, "#4ade80");
        }
      }
    }
  },
  drawOverlay(ctx, api) {
    const fc = api.frameCount !== undefined ? api.frameCount : frameCount;
    const { GROUND_Y } = api;

    const randomStars = [
      [78, 14], [92, 42], [108, 19], [124, 54], [148, 12], [166, 38],
      [234, 15], [252, 48], [274, 18], [296, 36], [315, 14], [326, 52],
      [84, 62], [176, 60], [225, 58], [308, 64]
    ];
    for (let i = 0; i < randomStars.length; i++) {
      const [sx, sy] = randomStars[i];
      const twinkle = ((fc + i * 17) % 40) < 28;
      ctx.fillStyle = twinkle ? "#e2e8f0" : "#64748b";
      ctx.fillRect(sx, sy, 1, 1);
    }

    const constellations = [
      [[96, 26], [107, 24], [116, 29], [125, 34], [127, 43], [140, 42], [141, 32], [125, 34]],
      [[264, 28], [273, 21], [284, 23], [292, 31], [283, 39], [272, 37], [264, 28]]
    ];
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    for (const c of constellations) {
      ctx.beginPath();
      ctx.moveTo(c[0][0], c[0][1]);
      for (let k = 1; k < c.length; k++) {
        ctx.lineTo(c[k][0], c[k][1]);
      }
      ctx.stroke();

      ctx.fillStyle = "#fef9c3";
      for (const [cx, cy] of c) {
        ctx.fillRect(cx, cy, 1, 1);
      }
    }

    ctx.fillStyle = "rgba(254, 249, 195, 0.16)";
    ctx.beginPath();
    ctx.arc(200, 22, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(200, 22, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#141f3e";
    ctx.beginPath();
    ctx.arc(203, 20, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(254, 249, 195, 0.4)";
    ctx.fillRect(197, GROUND_Y + 2, 6, 1);

    for (const tx of [155, 243]) {
      ctx.fillStyle = "#451a03";
      ctx.fillRect(tx, GROUND_Y - 20, 3, 20);
      ctx.fillRect(tx - 4, GROUND_Y - 18, 4, 2);
      ctx.fillRect(tx + 3, GROUND_Y - 19, 4, 2);
      ctx.fillStyle = "#14532d";
      ctx.fillRect(tx - 8, GROUND_Y - 25, 19, 5);
      ctx.fillStyle = "#166534";
      ctx.fillRect(tx - 6, GROUND_Y - 28, 15, 3);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(tx - 7, GROUND_Y - 20, 1, 7);
      ctx.fillRect(tx - 3, GROUND_Y - 20, 1, 5);
      ctx.fillRect(tx + 5, GROUND_Y - 20, 1, 6);
      ctx.fillRect(tx + 9, GROUND_Y - 20, 1, 8);
    }

    ctx.fillStyle = "#fde047";
    ctx.fillRect(173, GROUND_Y - 4, 1, 1);
    ctx.fillRect(226, GROUND_Y - 4, 1, 1);

    ctx.fillStyle = "rgba(134, 239, 172, 0.14)";
    const mistShift = Math.floor(Math.sin(fc * 0.02) * 8);
    ctx.fillRect(145 + mistShift, GROUND_Y - 3, 45, 2);
    ctx.fillRect(210 - mistShift, GROUND_Y - 3, 45, 2);

    ctx.fillStyle = "#bef264";
    for (let f = 0; f < 14; f++) {
      const fx = 135 + ((f * 23 + Math.floor(Math.sin(fc * 0.03 + f) * 16)) % 130 + 130) % 130;
      const fy = GROUND_Y - 5 - ((f * 7 + Math.floor(Math.cos(fc * 0.04 + f) * 6)) % 28 + 28) % 28;
      if ((fc + f * 5) % 16 < 11) ctx.fillRect(fx, fy, 1, 1);
    }

    const pulse = (fc >> 3) % 2 === 0;
    ctx.fillStyle = pulse ? "#4ade80" : "#22c55e";
    ctx.fillRect(199, GROUND_Y - 20, 2, 3);
    ctx.fillRect(199, GROUND_Y - 13, 2, 6);
    ctx.strokeStyle = "rgba(74, 222, 128, 0.42)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(200, GROUND_Y - 8, pulse ? 22 : 18, Math.PI, 0);
    ctx.stroke();
  }
});