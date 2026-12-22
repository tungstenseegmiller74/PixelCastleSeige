window.CastleBackGrid = null;

window.CastleArchitecture = {
  build(api, preset) {
    const {
      W, H, GROUND_Y, EMPTY, DIRT, GRASS, B_STONE, B_WOOD, B_ROOF,
      R_STONE, R_WOOD, R_ROOF, B_BACK, R_BACK, STONE_DARK, TORCH,
      grid, setCell, fillRect, drawCrenellations, towers, gates
    } = api;

    grid.fill(EMPTY);
    api.clearCastleSlots();
    window.CastleBackGrid = new Uint8Array(W * H);

    function setStructBack(x1, y1, w, h, el) {
      for (let y = y1; y < y1 + h; y++) {
        for (let x = x1; x < x1 + w; x++) {
          if (api.inBounds(x, y)) {
            window.CastleBackGrid[api.idx(x, y)] = el;
          }
        }
      }
    }

    function drawSturdyBattlements(x1, y, width, el) {
      for (let dx = 0; dx <= width - 3; dx += 5) {
        fillRect(x1 + dx, y - 1, 3, 2, el);
      }
    }

    fillRect(0, GROUND_Y, W, H - GROUND_Y, DIRT);
    fillRect(0, GROUND_Y, W, 2, GRASS);
    getMap(api.currentMap).build(api);

    for (let side = 0; side < 2; side++) {
      const stone = side === 0 ? B_STONE : R_STONE;
      const wood = side === 0 ? B_WOOD : R_WOOD;
      const roof = side === 0 ? B_ROOF : R_ROOF;
      const back = side === 0 ? B_BACK : R_BACK;

      const keepLeft = side === 0 ? 3 : W - 57;

      // 1. Structural Skeleton Backing (Stops 1px below battlement notches so sky shows cleanly!)
      setStructBack(keepLeft + 2, GROUND_Y - 67, 50, 67, STONE_DARK);

      // Warm Brown Wood Interior Backing for Intact Rooms
      fillRect(keepLeft + 2, GROUND_Y - 62, 50, 62, back);
      fillRect(keepLeft + 2, GROUND_Y - 2, 50, 2, STONE_DARK);

      const p0 = keepLeft;
      const p1 = keepLeft + 17;
      const p2 = keepLeft + 34;
      const p3 = keepLeft + 51;

      const colOuterX = side === 0 ? p0 + 10 : p2 + 10;
      const colMidX   = p1 + 10;
      const colInnerX = side === 0 ? p2 + 10 : p0 + 10;

      if (side === 0) {
        // Sloped Outer Curtain Buttress
        fillRect(p0 - 3, GROUND_Y - 12, 3, 12, stone);
        fillRect(p0 - 2, GROUND_Y - 26, 2, 14, stone);
        fillRect(p0 - 1, GROUND_Y - 40, 1, 14, stone);
        fillRect(p0 - 3, GROUND_Y - 12, 3, 1, STONE_DARK);
        fillRect(p0 - 2, GROUND_Y - 26, 2, 1, STONE_DARK);

        // Main Vertical Stone Piers
        fillRect(p0, GROUND_Y - 84, 3, 84, stone);
        fillRect(p1, GROUND_Y - 78, 3, 78, stone);
        fillRect(p2, GROUND_Y - 72, 3, 72, stone);
        fillRect(p3, GROUND_Y - 64, 4, 42, stone);

        // Grand Donjon Keep Tower (Solid stone all the way down to ceiling — zero gap!)
        const c1 = p0 + 10;
        fillRect(p0, GROUND_Y - 85, 20, 23, stone);
        fillRect(p0, GROUND_Y - 85, 20, 1, STONE_DARK);
        fillRect(p0 + 1, GROUND_Y - 71, 18, 1, STONE_DARK);
        api.drawPointedRoof(c1, GROUND_Y - 85, 10, 15, roof);
        fillRect(p0 + 4, GROUND_Y - 81, 2, 6, STONE_DARK);
        fillRect(p0 + 14, GROUND_Y - 81, 2, 6, STONE_DARK);

        // Mid Keep Spire Tower (Solid stone down to ceiling)
        const c2 = p1 + 9;
        fillRect(p1 + 1, GROUND_Y - 77, 18, 15, stone);
        fillRect(p1 + 1, GROUND_Y - 77, 18, 1, STONE_DARK);
        fillRect(p1 + 1, GROUND_Y - 67, 18, 1, STONE_DARK);
        api.drawPointedRoof(c2, GROUND_Y - 77, 9, 12, roof);
        fillRect(p1 + 9, GROUND_Y - 74, 2, 5, STONE_DARK);

        // 3rd Keep Tower
        fillRect(p2 + 1, GROUND_Y - 67, 18, 5, stone);
        fillRect(p2 + 1, GROUND_Y - 62, 18, 1, STONE_DARK);
        drawSturdyBattlements(p2 + 1, GROUND_Y - 68, 18, stone);
      } else {
        // Sloped Outer Curtain Buttress (Mirrored)
        fillRect(p3 + 3, GROUND_Y - 12, 3, 12, stone);
        fillRect(p3 + 3, GROUND_Y - 26, 2, 14, stone);
        fillRect(p3 + 3, GROUND_Y - 40, 1, 14, stone);
        fillRect(p3 + 3, GROUND_Y - 12, 3, 1, STONE_DARK);
        fillRect(p3 + 3, GROUND_Y - 26, 2, 1, STONE_DARK);

        // Main Vertical Stone Piers
        fillRect(p0 - 1, GROUND_Y - 64, 4, 42, stone);
        fillRect(p1, GROUND_Y - 72, 3, 72, stone);
        fillRect(p2, GROUND_Y - 78, 3, 78, stone);
        fillRect(p3, GROUND_Y - 84, 3, 84, stone);

        // Grand Donjon Keep Tower (Mirrored solid stone down to ceiling)
        const c1 = p2 + 10;
        fillRect(p2, GROUND_Y - 85, 20, 23, stone);
        fillRect(p2, GROUND_Y - 85, 20, 1, STONE_DARK);
        fillRect(p2 + 1, GROUND_Y - 71, 18, 1, STONE_DARK);
        api.drawPointedRoof(c1, GROUND_Y - 85, 10, 15, roof);
        fillRect(p2 + 4, GROUND_Y - 81, 2, 6, STONE_DARK);
        fillRect(p2 + 14, GROUND_Y - 81, 2, 6, STONE_DARK);

        // Mid Keep Spire Tower (Mirrored solid stone down to ceiling)
        const c2 = p1 + 9;
        fillRect(p1, GROUND_Y - 77, 18, 15, stone);
        fillRect(p1, GROUND_Y - 77, 18, 1, STONE_DARK);
        fillRect(p1, GROUND_Y - 67, 18, 1, STONE_DARK);
        api.drawPointedRoof(c2, GROUND_Y - 77, 9, 12, roof);
        fillRect(p1 + 8, GROUND_Y - 74, 2, 5, STONE_DARK);

        // 3rd Keep Tower
        fillRect(p0, GROUND_Y - 67, 18, 5, stone);
        fillRect(p0, GROUND_Y - 62, 18, 1, STONE_DARK);
        drawSturdyBattlements(p0, GROUND_Y - 68, 18, stone);
      }

      // 2. Chiseled Weathered Stone Bailey Curtain Wall
      const courtLeft = side === 0 ? 55 : W - 75;
      const turretX = side === 0 ? 75 : W - 75;

      fillRect(courtLeft, GROUND_Y - 22, 20, 22, STONE_DARK);
      fillRect(courtLeft, GROUND_Y - 25, 20, 3, stone);
      fillRect(courtLeft, GROUND_Y - 22, 20, 1, STONE_DARK);
      drawSturdyBattlements(courtLeft + 1, GROUND_Y - 26, 18, stone);

      // 3. Barbican Gatehouse Tower (Raised 1px to GROUND_Y - 32 so ballista sits flush with zero gap!)
      setStructBack(turretX - 3, GROUND_Y - 31, 7, 13, STONE_DARK);

      fillRect(turretX - 5, GROUND_Y - 32, 11, 13, stone);
      fillRect(turretX - 5, GROUND_Y - 20, 11, 1, STONE_DARK);
      drawSturdyBattlements(turretX - 6, GROUND_Y - 33, 13, stone);

      // Non-Solid Chiseled Stone Gatehouse Pillars & Deep Slate Tunnel
      fillRect(turretX - 5, GROUND_Y - 19, 11, 19, STONE_DARK);

      towers[side].x = turretX;
      towers[side].y = GROUND_Y - 32;
      gates[side].x = turretX;

      // 4. Keep Floors + Vaulted Room Archway Corners
      const floor1Y = GROUND_Y - 22;
      const floor2Y = GROUND_Y - 43;
      const floor3Y = GROUND_Y - 62;
      const floorMat = preset === "fortress" ? stone : wood;

      fillRect(keepLeft + 3, floor1Y, 48, 2, floorMat);
      fillRect(keepLeft + 3, floor1Y + 2, 48, 1, STONE_DARK);
      fillRect(keepLeft + 3, floor2Y, 48, 2, floorMat);
      fillRect(keepLeft + 3, floor2Y + 2, 48, 1, STONE_DARK);
      fillRect(keepLeft + 3, floor3Y, 48, 2, stone);
      fillRect(keepLeft + 3, floor3Y + 2, 48, 1, STONE_DARK);

      const cols = [p0 + 3, p1 + 3, p2 + 3];
      const floors = [GROUND_Y, floor1Y, floor2Y];
      for (const cx of cols) {
        for (const fy of floors) {
          setCell(cx, fy - 17, STONE_DARK);
          setCell(cx + 1, fy - 18, STONE_DARK);
          setCell(cx + 13, fy - 17, STONE_DARK);
          setCell(cx + 12, fy - 18, STONE_DARK);
        }
      }

      // 5. 9 Castle Room Slots
      api.addCastleSlot({ side, kind: "gold",  unitType: -1, x: colOuterX, y: GROUND_Y - 1, hp: 60, maxHp: 60, alive: true });
      api.addCastleSlot({ side, kind: "food",  unitType: -1, x: colMidX,   y: GROUND_Y - 1, hp: 60, maxHp: 60, alive: true });
      api.addCastleSlot({ side, kind: "troop", unitType: 0,  x: colInnerX, y: GROUND_Y - 1, hp: 42, maxHp: 42, alive: true });

      api.addCastleSlot({ side, kind: "troop", unitType: 3,  x: colOuterX, y: floor1Y,      hp: 45, maxHp: 45, alive: true });
      api.addCastleSlot({ side, kind: "troop", unitType: 2,  x: colMidX,   y: floor1Y,      hp: 42, maxHp: 42, alive: true });
      api.addCastleSlot({ side, kind: "troop", unitType: 1,  x: colInnerX, y: floor1Y,      hp: 42, maxHp: 42, alive: true });

      api.addCastleSlot({ side, kind: "men",   unitType: -1, x: colOuterX, y: floor2Y,      hp: 60, maxHp: 60, alive: true });
      api.addCastleSlot({ side, kind: "troop", unitType: 4,  x: colMidX,   y: floor2Y,      hp: 75, maxHp: 75, alive: true });
      api.addCastleSlot({ side, kind: "men",   unitType: -1, x: colInnerX, y: floor2Y,      hp: 60, maxHp: 60, alive: true });
    }
  }
};