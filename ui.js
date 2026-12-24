const FIXED_BALLISTA_POWER = 6.7;
const BOULDER_BALLISTA_POWER = 8.4;

// Focused sweet-spot aiming angles (-65 deg high lob to +22 deg low gate shot)
const AIM_MIN_DEG = -65;
const AIM_MAX_DEG = 22;

const isTouchDevice = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 1100);
let mobileUiMode = "auto"; // "auto" | "on" | "off"

window.aimGuideState = {
  active: false,
  side: 0
};

let campaignRenderRafId = null;

function isPortraitRotated() {
  return window.innerWidth <= 1100 && window.innerHeight > window.innerWidth;
}

function isMobileModeActive() {
  if (mobileUiMode === "on") return true;
  if (mobileUiMode === "off") return false;
  return isTouchDevice;
}

function getBallistaPower(side) {
  const ammoCfg = getClanAmmoList(side)[towers[side].ammo];
  const isBoulder = ammoCfg && (ammoCfg.style === "boulder" || ammoCfg.style === "fire_boulder");
  return isBoulder ? BOULDER_BALLISTA_POWER : FIXED_BALLISTA_POWER;
}

function selectAmmo(side, ammoIdx) {
  towers[side].ammo = ammoIdx;
  towers[side].power = getBallistaPower(side);
  const selector = side === 0 ? ".blue-ammo" : ".red-ammo";
  document.querySelectorAll(selector).forEach(b => {
    b.classList.toggle("active", parseInt(b.dataset.ammo, 10) === ammoIdx);
  });
  document.querySelectorAll(`.m-ammo-btn-${side}`).forEach(b => {
    b.classList.toggle("active", parseInt(b.dataset.ammo, 10) === ammoIdx);
  });
}

function cycleAmmo(side) {
  const next = (towers[side].ammo + 1) % 4;
  selectAmmo(side, next);
}

function setTowerAngleFromRatio(side, ratio) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const deg = AIM_MIN_DEG + clamped * (AIM_MAX_DEG - AIM_MIN_DEG);
  const rad = (deg * Math.PI) / 180;
  towers[side].power = getBallistaPower(side);
  if (side === 0) {
    towers[0].angle = rad;
  } else {
    towers[1].angle = Math.PI - rad;
  }
  syncMobileAimKnob(side);
}

function getTowerAngleRatio(side) {
  const deg = side === 0
    ? (towers[0].angle * 180) / Math.PI
    : ((Math.PI - towers[1].angle) * 180) / Math.PI;
  const ratio = (deg - AIM_MIN_DEG) / (AIM_MAX_DEG - AIM_MIN_DEG);
  return Math.max(0, Math.min(1, ratio));
}

function syncMobileAimKnob(side) {
  const knob = document.getElementById(side === 0 ? "p1-aim-knob" : "p2-aim-knob");
  if (knob) {
    const r = getTowerAngleRatio(side);
    knob.style.top = `${12 + r * 76}%`;
  }
}

function syncBottomBarLayout() {
  const mobileDock = document.getElementById("mobile-dock");
  const bottomBar = document.getElementById("bottom-bar");
  const pod1 = document.getElementById("mobile-pod-1");
  const deskHeroBar = document.getElementById("desktop-hero-bar");

  const useMobile = isMobileModeActive() && !onStartScreen;
  const isTwoPlayer = !aiEnabled && !aiVsAi;

  if (mobileDock) {
    mobileDock.classList.toggle("hidden", !useMobile);
    mobileDock.classList.toggle("two-player-mobile", useMobile && isTwoPlayer);
  }
  if (pod1) {
    pod1.classList.toggle("hidden", !isTwoPlayer);
  }
  if (bottomBar) {
    bottomBar.classList.toggle("hidden", useMobile);
    bottomBar.classList.toggle("one-player-mode", !isTwoPlayer);
  }

  for (let side = 0; side < 2; side++) {
    const battleDeck = document.getElementById(`mobile-battle-deck-${side}`);
    const heroDeck = document.getElementById(`hero-touch-bar-${side}`);
    const heroActive = window.HeroSystem && window.HeroSystem.isHeroActive(side) && !aiVsAi && !(side === 1 && aiEnabled);
    if (battleDeck && heroDeck) {
      battleDeck.classList.toggle("hidden", heroActive);
      heroDeck.classList.toggle("hidden", !heroActive);
    }
    syncMobileAimKnob(side);
  }

  if (deskHeroBar) {
    const p1HeroDesktop = !useMobile && window.HeroSystem && window.HeroSystem.isHeroActive(0) && !aiVsAi;
    deskHeroBar.classList.toggle("hidden", !p1HeroDesktop);
  }
}

function syncClanUI() {
  const p1AmmoKeys = ["Z", "X", "C", "V"];
  const p2AmmoKeys = ["U", "I", "O", "P"];

  syncBottomBarLayout();

  for (let side = 0; side < 2; side++) {
    towers[side].power = getBallistaPower(side);
    const tc = getTeamColors(side);
    const badge = document.getElementById(side === 0 ? "p1-badge" : "p2-badge");
    const hud = document.querySelector(side === 0 ? ".blue-hud" : ".red-hud");
    const panel = document.getElementById(side === 0 ? "p1-panel" : "p2-panel");
    const sel = document.getElementById(side === 0 ? "p1-clan-select" : "p2-clan-select");
    const aLbl = document.getElementById(side === 0 ? "p1-ammo-lbl" : "p2-ammo-lbl");

    if (badge) { badge.textContent = tc.label; badge.className = "team-badge " + tc.badgeClass; }
    if (hud)   { hud.className = "hud-group " + (side === 0 ? "blue-hud" : "red-hud") + (tc.hudClass ? " " + tc.hudClass : ""); }
    if (panel) { panel.className = "player-panel " + tc.panelClass; }
    if (sel)   { sel.className = "clan-sel" + (tc.selClass ? " " + tc.selClass : ""); }
    if (aLbl)  {
      aLbl.textContent = tc.ammoLbl.replace("Ammo:", "Ballista & Army:");
      aLbl.className = "panel-label " + (
        tc.selClass === "viking-sel" ? "viking-lbl"
          : tc.selClass === "greek-sel" ? "greek-lbl"
          : tc.selClass === "samurai-sel" ? "samurai-lbl"
          : tc.selClass === "undead-sel" ? "undead-lbl"
          : side === 0 ? "blue-lbl" : "red-lbl"
      );
    }

    const ammoList = getClanAmmoList(side);
    const keys = side === 0 ? p1AmmoKeys : p2AmmoKeys;
    for (let a = 0; a < 4; a++) {
      const aBtn = document.getElementById(`a-btn-${side}-${a}`);
      if (aBtn) aBtn.textContent = `[${keys[a]}] ${ammoList[a].name}`;
      const maBtn = document.getElementById(`ma-btn-${side}-${a}`);
      if (maBtn) maBtn.textContent = ammoList[a].name;
    }
  }

  for (let u = 0; u < 5; u++) {
    const bTool = document.getElementById(`b-tool-${u}`);
    if (bTool) {
      const n0 = getUnitSpec(0, u).name;
      const n1 = getUnitSpec(1, u).name;
      bTool.textContent = n0 === n1 ? n0 : `${n0}/${n1}`;
    }
  }
}

function syncUnitButtons() {
  recountCastleStats(false);
  for (let side = 0; side < 2; side++) {
    const usedMen = getActiveFieldMen(side);
    const maxMen = teams[side].maxMen;
    for (let u = 0; u < 5; u++) {
      const btn = document.getElementById(`u-btn-${side}-${u}`);
      const mBtn = document.getElementById(`mu-btn-${side}-${u}`);
      const spec = getUnitSpec(side, u);
      const keyHint = side === 0 ? (u + 1) : ((u + 6) % 10);
      const hasRoom = hasLivingTroopRoom(side, u);
      const hasMenCap = (usedMen + spec.men) <= maxMen;
      const available = hasRoom && hasMenCap;

      if (btn) {
        btn.classList.toggle("locked", !available);
        btn.disabled = !available;
        if (!hasRoom) btn.textContent = `[${keyHint}] ${spec.name} [LOST]`;
        else if (!hasMenCap) btn.textContent = `[${keyHint}] ${spec.name} [FULL]`;
        else btn.textContent = u === 4 ? `[${keyHint}] ${spec.name} (${spec.food}F/3M)` : `[${keyHint}] ${spec.name} (${spec.food}F)`;
      }

      if (mBtn) {
        mBtn.classList.toggle("locked", !available);
        mBtn.disabled = !available;
        if (!hasRoom) mBtn.textContent = `${spec.name} [LOST]`;
        else if (!hasMenCap) mBtn.textContent = `${spec.name} [FULL]`;
        else mBtn.textContent = `${spec.name} (${spec.food}F)`;
      }
    }
  }
}

function updateHUD() {
  recountCastleStats(false);
  syncBottomBarLayout();

  const bPct = Math.max(0, Math.round((teams[0].blocks / teams[0].initBlocks) * 100));
  const rPct = Math.max(0, Math.round((teams[1].blocks / teams[1].initBlocks) * 100));

  const bFoodSec = (teams[0].foodRate * 60).toFixed(1);
  const rFoodSec = (teams[1].foodRate * 60).toFixed(1);

  const bUsedMen = getActiveFieldMen(0);
  const rUsedMen = getActiveFieldMen(1);

  const compactHud = isMobileModeActive();

  document.getElementById("blue-rooms").textContent = compactHud ? `${teams[0].aliveRooms}/9` : `Rooms: ${teams[0].aliveRooms}/9`;
  document.getElementById("blue-food").textContent = compactHud ? `${Math.floor(teams[0].food)}F (+${bFoodSec})` : `Food: ${Math.floor(teams[0].food)} (+${bFoodSec}/s)`;
  document.getElementById("blue-men").textContent = compactHud ? `${bUsedMen}/${teams[0].maxMen}M` : `Men: ${bUsedMen}/${teams[0].maxMen}`;
  document.getElementById("blue-gold").textContent = compactHud ? `${Math.floor(teams[0].gold)}G` : `Gold: ${Math.floor(teams[0].gold)}`;

  document.getElementById("red-rooms").textContent = compactHud ? `${teams[1].aliveRooms}/9` : `Rooms: ${teams[1].aliveRooms}/9`;
  document.getElementById("red-food").textContent = compactHud ? `${Math.floor(teams[1].food)}F (+${rFoodSec})` : `Food: ${Math.floor(teams[1].food)} (+${rFoodSec}/s)`;
  document.getElementById("red-men").textContent = compactHud ? `${rUsedMen}/${teams[1].maxMen}M` : `Men: ${rUsedMen}/${teams[1].maxMen}`;
  document.getElementById("red-gold").textContent = compactHud ? `${Math.floor(teams[1].gold)}G` : `Gold: ${Math.floor(teams[1].gold)}`;

  if (typeof updateHeroUI === "function") {
    updateHeroUI();
  }

  for (let side = 0; side < 2; side++) {
    const deskHero = document.getElementById(`hero-btn-${side}`);
    const mobHero = document.getElementById(`m-hero-btn-${side}`);
    const deckStatus = document.getElementById(`hero-deck-status-${side}`);
    if (deskHero && mobHero) {
      const cleanLabel = deskHero.textContent
        .replace("[H] ", "")
        .replace("[B] ", "")
        .replace(" READY!", "");
      mobHero.textContent = cleanLabel;
      mobHero.disabled = deskHero.disabled;
      mobHero.className = "hero-btn m-hero-btn" +
        (deskHero.classList.contains("ready") ? " ready" : "") +
        (deskHero.classList.contains("active-hero") ? " active-hero" : "");
      if (deckStatus) deckStatus.textContent = cleanLabel;
    }
  }

  if (!gameOver && !buildMode && !onStartScreen) {
    const winRes = getMode(currentMode).checkWin(getSharedApi(), bPct, rPct);
    if (winRes) endMatch(winRes.winner, winRes.reason);
  }
}

function updateHeldTurretKeys() {
  towers[0].power = getBallistaPower(0);
  if (!aiEnabled) towers[1].power = getBallistaPower(1);

  const minRad = (AIM_MIN_DEG * Math.PI) / 180;
  const maxRad = (AIM_MAX_DEG * Math.PI) / 180;

  if (heldKeys.has("w") || heldKeys.has("W")) {
    towers[0].angle = Math.max(minRad, towers[0].angle - 0.022);
    syncMobileAimKnob(0);
  }
  if (heldKeys.has("s") || heldKeys.has("S")) {
    towers[0].angle = Math.min(maxRad, towers[0].angle + 0.022);
    syncMobileAimKnob(0);
  }

  if (!aiEnabled) {
    if (heldKeys.has("ArrowUp")) {
      towers[1].angle = Math.min(Math.PI - minRad, towers[1].angle + 0.022);
      syncMobileAimKnob(1);
    }
    if (heldKeys.has("ArrowDown")) {
      towers[1].angle = Math.max(Math.PI - maxRad, towers[1].angle - 0.022);
      syncMobileAimKnob(1);
    }
  }
}

let activePointers = new Map();
const aimTrackPointers = [null, null];

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const targetRatio = W / H;
  let normX, normY;

  if (isPortraitRotated()) {
    // Rotated 90deg CW: visual X runs top->bottom (clientY), visual Y runs left->right (clientX - rect.left)
    const visW = rect.height;
    const visH = rect.width;
    const visRatio = visW / visH;
    let drawW = visW, drawH = visH, offX = 0, offY = 0;
    if (visRatio > targetRatio) {
      drawW = visH * targetRatio;
      offX = (visW - drawW) / 2;
    } else {
      drawH = visW / targetRatio;
      offY = (visH - drawH) / 2;
    }
    normX = ((e.clientY - rect.top) - offX) / drawW;
    normY = ((e.clientX - rect.left) - offY) / drawH;
  } else {
    const rectRatio = rect.width / rect.height;
    let drawW = rect.width, drawH = rect.height, offX = 0, offY = 0;
    if (rectRatio > targetRatio) {
      drawW = rect.height * targetRatio;
      offX = (rect.width - drawW) / 2;
    } else {
      drawH = rect.width / targetRatio;
      offY = (rect.height - drawH) / 2;
    }
    normX = (e.clientX - rect.left - offX) / drawW;
    normY = (e.clientY - rect.top - offY) / drawH;
  }

  return {
    x: Math.max(0, Math.min(W, normX * W)),
    y: Math.max(0, Math.min(H, normY * H))
  };
}

function handleRoomCustomize(pt) {
  const gx = Math.floor(pt.x);
  const gy = Math.floor(pt.y);
  if (!inBounds(gx, gy) || gy >= GROUND_Y - 1) return;

  let side = -1;
  if (gx >= 4 && gx <= 62) side = 0;
  else if (gx >= W - 62 && gx <= W - 4) side = 1;
  else return;

  for (const s of castleSlots) {
    if (s.side === side && Math.abs(gx - s.x) <= 8 && Math.abs(gy - (s.y - 8)) <= 10) {
      if (buildTool.startsWith("room-")) {
        const newType = parseInt(buildTool.split("-")[1], 10);
        s.kind = "troop";
        s.unitType = newType;
        s.hp = newType === 4 ? 75 : 42;
      } else if (buildTool === "food" || buildTool === "men" || buildTool === "gold") {
        const sameKindCount = castleSlots.filter(r => r.side === side && r.kind === buildTool && r !== s).length;
        const troopRoomsCount = castleSlots.filter(r => r.side === side && r.kind === "troop" && r !== s).length;
        if (sameKindCount >= 3 || troopRoomsCount < 1) {
          SFX.impact(false);
          addPuff(s.x, s.y - 7, "#ef4444");
          return;
        }
        s.kind = buildTool;
        s.unitType = -1;
        s.hp = 60;
      }
      s.maxHp = s.hp;
      s.alive = true;
      SFX.chime();
      addPuff(s.x, s.y - 7, getTeamColors(side).glow);
      recountCastleStats(false);
      syncUnitButtons();
      return;
    }
  }
}

function aimTowerAtPoint(side, tx, ty) {
  const t = towers[side];
  t.power = getBallistaPower(side);
  const ammoCfg = getClanAmmoList(side)[t.ammo];
  const isBoulder = ammoCfg.style === "boulder" || ammoCfg.style === "fire_boulder";
  const g = isBoulder ? 0.16 : 0.11;
  const v = t.power * ammoCfg.speedMult;

  const dx = side === 0 ? (tx - t.x) : (t.x - tx);
  const safeDx = Math.max(16, dx);
  const dy = ty - (t.y - 2);

  const v2 = v * v;
  const disc = v2 * v2 - g * (g * safeDx * safeDx + 2 * dy * v2);
  let elevAngle;
  if (disc >= 0) {
    elevAngle = -Math.atan2(v2 - Math.sqrt(disc), g * safeDx);
  } else {
    elevAngle = Math.atan2(dy, safeDx);
  }

  const minRad = (AIM_MIN_DEG * Math.PI) / 180;
  const maxRad = (AIM_MAX_DEG * Math.PI) / 180;
  elevAngle = Math.max(minRad, Math.min(maxRad, elevAngle));

  if (side === 0) {
    t.angle = elevAngle;
  } else {
    t.angle = Math.PI - elevAngle;
  }
  syncMobileAimKnob(side);
}

function recordAngleSnapshot(info, angle) {
  const now = performance.now();
  info.history.push({ time: now, angle });
  while (info.history.length > 1 && now - info.history[0].time > 120) {
    info.history.shift();
  }
}

function getAntiJitterAngle(info, fallbackAngle) {
  const now = performance.now();
  for (let i = info.history.length - 1; i >= 0; i--) {
    if (now - info.history[i].time >= 45) {
      return info.history[i].angle;
    }
  }
  return fallbackAngle;
}

function stopCampaignRenderLoop() {
  if (campaignRenderRafId !== null) {
    cancelAnimationFrame(campaignRenderRafId);
    campaignRenderRafId = null;
  }
}

function stepCampaignOverlayRender() {
  const overlay = document.getElementById("campaign-overlay");
  const campCanvas = document.getElementById("campaignCanvas");
  if (!overlay || overlay.classList.contains("hidden") || !campCanvas) {
    campaignRenderRafId = null;
    return;
  }

  const campCtx = campCanvas.getContext("2d");
  if (campCtx && window.CampaignWorld && typeof window.CampaignWorld.render === "function") {
    window.CampaignWorld.render(campCtx, {
      width: campCanvas.width,
      height: campCanvas.height,
      tick: frameCount,
      units
    });
  }

  const mech = window.CampaignMechanics;
  if (mech && mech.view === "battle" && typeof window.startCampaignBattle === "function") {
    const cfg = typeof mech.confirmBattle === "function" ? mech.confirmBattle(null) : null;
    if (cfg) {
      closeCampaignOverlay(false);
      window.startCampaignBattle(cfg);
      return;
    }
  }

  campaignRenderRafId = requestAnimationFrame(stepCampaignOverlayRender);
}

function openCampaignOverlay() {
  const overlay = document.getElementById("campaign-overlay");
  const startEl = document.getElementById("start-screen");
  if (!overlay) return;

  if (startEl) startEl.classList.add("hidden");
  overlay.classList.remove("hidden");
  overlay.style.display = "flex";

  if (window.CampaignMechanics) {
    if (window.CampaignSave && typeof window.CampaignSave.hasActivePlayer === "function" && window.CampaignSave.hasActivePlayer()) {
      window.CampaignMechanics.view = "world";
    } else if (typeof window.CampaignMechanics.openNameScreen === "function") {
      window.CampaignMechanics.openNameScreen();
    } else {
      window.CampaignMechanics.view = "start";
    }
  }

  stopCampaignRenderLoop();
  stepCampaignOverlayRender();
}

function closeCampaignOverlay(reopenMenu = true) {
  const overlay = document.getElementById("campaign-overlay");
  stopCampaignRenderLoop();
  if (overlay) {
    overlay.classList.add("hidden");
    overlay.style.display = "none";
  }
  if (reopenMenu) {
    openStartScreen();
  }
}

function openStartScreen() {
  closeCampaignOverlay(false);
  onStartScreen = true;
  activePointers.clear();
  aimTrackPointers[0] = null;
  aimTrackPointers[1] = null;
  window.aimGuideState.active = false;
  document.getElementById("banner").classList.add("hidden");
  document.getElementById("start-screen").classList.remove("hidden");
  syncBottomBarLayout();
  populateStartScreen(getSharedApi());
}

function closeStartScreen(openCustomize) {
  closeCampaignOverlay(false);
  onStartScreen = false;
  activePointers.clear();
  aimTrackPointers[0] = null;
  aimTrackPointers[1] = null;
  window.aimGuideState.active = false;
  document.getElementById("start-screen").classList.add("hidden");
  resetMatch();
  syncBottomBarLayout();
  if (openCustomize) {
    buildMode = true;
    document.getElementById("build-btn").textContent = "Done Rooms";
    document.getElementById("build-btn").classList.add("active");
    document.getElementById("build-bar").classList.remove("hidden");
  }
}

function populateMapDropdown() {
  const mapSel = document.getElementById("map-select");
  if (!mapSel) return;
  mapSel.innerHTML = "";
  for (const id of window.MAP_ORDER) {
    const m = window.MAP_REGISTRY[id];
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = m.name;
    mapSel.appendChild(opt);
  }
  mapSel.value = currentMap;
}

function bindCustomAimTrack(trackId, side) {
  const track = document.getElementById(trackId);
  if (!track) return;

  const updateFromEvent = e => {
    const rect = track.getBoundingClientRect();
    let ratio;
    if (isPortraitRotated()) {
      const pad = rect.width * 0.1;
      const usableW = Math.max(10, rect.width - pad * 2);
      ratio = (rect.right - e.clientX - pad) / usableW;
    } else {
      const pad = rect.height * 0.1;
      const usableH = Math.max(10, rect.height - pad * 2);
      ratio = (e.clientY - rect.top - pad) / usableH;
    }
    setTowerAngleFromRatio(side, ratio);
    window.aimGuideState = { active: true, side };
  };

  track.addEventListener("pointerdown", e => {
    e.preventDefault();
    e.stopPropagation();
    aimTrackPointers[side] = e.pointerId;
    if (track.setPointerCapture) {
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
    }
    updateFromEvent(e);
  });

  track.addEventListener("pointermove", e => {
    if (aimTrackPointers[side] !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromEvent(e);
  });

  const endTrack = e => {
    if (aimTrackPointers[side] !== e.pointerId) return;
    e.stopPropagation();
    aimTrackPointers[side] = null;
    if (aimTrackPointers[0] === null && aimTrackPointers[1] === null && activePointers.size === 0) {
      window.aimGuideState.active = false;
    }
  };
  track.addEventListener("pointerup", endTrack);
  track.addEventListener("pointercancel", endTrack);
}

function bindGameUI() {
  canvas.addEventListener("pointerdown", e => {
    e.preventDefault();
    if (onStartScreen) return;
    const pt = getCanvasCoords(e);
    if (buildMode) { handleRoomCustomize(pt); return; }
    if (aiVsAi || gameOver) return;

    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }

    const side = (!aiEnabled && pt.x > W / 2) ? 1 : 0;
    const t = towers[side];
    t.power = getBallistaPower(side);

    aimTowerAtPoint(side, pt.x, pt.y);

    const info = {
      side,
      startX: pt.x,
      startY: pt.y,
      isTouch: e.pointerType === "touch",
      dragged: false,
      history: []
    };
    recordAngleSnapshot(info, t.angle);
    activePointers.set(e.pointerId, info);
    window.aimGuideState = { active: true, side };
  });

  canvas.addEventListener("pointermove", e => {
    if (!activePointers.has(e.pointerId) || buildMode || onStartScreen || aiVsAi || gameOver) return;
    e.preventDefault();
    const pt = getCanvasCoords(e);
    const info = activePointers.get(e.pointerId);
    if (Math.hypot(pt.x - info.startX, pt.y - info.startY) > 3) {
      info.dragged = true;
    }

    aimTowerAtPoint(info.side, pt.x, pt.y);
    recordAngleSnapshot(info, towers[info.side].angle);
  });

  const finishCanvasPointer = (e, shouldFire) => {
    if (!activePointers.has(e.pointerId)) return;
    const info = activePointers.get(e.pointerId);
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0 && aimTrackPointers[0] === null && aimTrackPointers[1] === null) {
      window.aimGuideState.active = false;
    }

    if (shouldFire && !buildMode && !onStartScreen && !aiVsAi && !gameOver) {
      const t = towers[info.side];
      t.power = getBallistaPower(info.side);
      if (info.isTouch && info.dragged) {
        t.angle = getAntiJitterAngle(info, t.angle);
      }
      syncMobileAimKnob(info.side);
      fireCrossbow(info.side);
    }
  };

  canvas.addEventListener("pointerup", e => {
    e.preventDefault();
    finishCanvasPointer(e, true);
  });

  canvas.addEventListener("pointercancel", e => {
    finishCanvasPointer(e, false);
  });

  bindCustomAimTrack("p1-aim-track", 0);
  bindCustomAimTrack("p2-aim-track", 1);

  const p1SliderFire = document.getElementById("p1-slider-fire");
  if (p1SliderFire) {
    p1SliderFire.addEventListener("pointerdown", e => {
      e.preventDefault();
      e.stopPropagation();
      if (!aiVsAi) fireCrossbow(0);
    });
  }

  const p2SliderFire = document.getElementById("p2-slider-fire");
  if (p2SliderFire) {
    p2SliderFire.addEventListener("pointerdown", e => {
      e.preventDefault();
      e.stopPropagation();
      if (!aiEnabled && !aiVsAi) fireCrossbow(1);
    });
  }

  document.querySelectorAll(".m-card-btn[data-unit]").forEach(btn => {
    btn.addEventListener("pointerdown", e => {
      e.stopPropagation();
    });
    btn.addEventListener("click", () => {
      const side = parseInt(btn.dataset.side, 10);
      if (!aiVsAi && !(side === 1 && aiEnabled)) {
        spawnUnit(side, parseInt(btn.dataset.unit, 10));
      }
    });
  });

  document.querySelectorAll(".m-card-btn[data-ammo]").forEach(btn => {
    btn.addEventListener("pointerdown", e => {
      e.stopPropagation();
    });
    btn.addEventListener("click", () => {
      const side = parseInt(btn.dataset.side, 10);
      if (!aiVsAi && !(side === 1 && aiEnabled)) {
        selectAmmo(side, parseInt(btn.dataset.ammo, 10));
      }
    });
  });

  [0, 1].forEach(side => {
    const mobHeroBtn = document.getElementById(`m-hero-btn-${side}`);
    if (mobHeroBtn) {
      mobHeroBtn.addEventListener("pointerdown", e => {
        e.stopPropagation();
      });
      mobHeroBtn.addEventListener("click", () => {
        if (!aiVsAi && !(side === 1 && aiEnabled) && typeof triggerHeroMode === "function") {
          triggerHeroMode(side);
        }
      });
    }
  });

  const sliderToggleBtn = document.getElementById("slider-toggle-btn");
  if (sliderToggleBtn) {
    sliderToggleBtn.textContent = isMobileModeActive() ? "Touch UI: ON" : "Touch UI: OFF";
    sliderToggleBtn.classList.toggle("on", isMobileModeActive());
    sliderToggleBtn.addEventListener("click", function () {
      const currentlyOn = isMobileModeActive();
      mobileUiMode = currentlyOn ? "off" : "on";
      const nowOn = isMobileModeActive();
      this.textContent = nowOn ? "Touch UI: ON" : "Touch UI: OFF";
      this.classList.toggle("on", nowOn);
      syncBottomBarLayout();
    });
  }

  const campaignBtn = document.getElementById("campaign-btn");
  if (campaignBtn) {
    campaignBtn.addEventListener("click", openCampaignOverlay);
  }

  const closeCampaignBtn = document.getElementById("close-campaign-btn");
  if (closeCampaignBtn) {
    closeCampaignBtn.addEventListener("click", () => closeCampaignOverlay(true));
  }

  const campCanvas = document.getElementById("campaignCanvas");
  if (campCanvas) {
    campCanvas.addEventListener("click", e => {
      if (window.CampaignWorld && typeof window.CampaignWorld.onClick === "function") {
        window.CampaignWorld.onClick(e, campCanvas, {
          width: campCanvas.width,
          height: campCanvas.height,
          tick: frameCount,
          units
        });
      }
      stepCampaignOverlayRender();
    });
  }

  window.addEventListener("keydown", e => {
    if (onStartScreen || aiVsAi) return;
    heldKeys.add(e.key);
    const k = e.key.toLowerCase();
    if (e.key === " ") { e.preventDefault(); fireCrossbow(0); }
    else if (k === "q") cycleAmmo(0);
    else if (k === "z") selectAmmo(0, 0);
    else if (k === "x") selectAmmo(0, 1);
    else if (k === "c") selectAmmo(0, 2);
    else if (k === "v") selectAmmo(0, 3);
    else if (k === "h") {
      if (typeof triggerHeroMode === "function") triggerHeroMode(0);
    }
    else if (e.key === "1") spawnUnit(0, 0);
    else if (e.key === "2") spawnUnit(0, 1);
    else if (e.key === "3") spawnUnit(0, 2);
    else if (e.key === "4") spawnUnit(0, 3);
    else if (e.key === "5") spawnUnit(0, 4);

    if (!aiEnabled) {
      if (e.key === "Enter") { e.preventDefault(); fireCrossbow(1); }
      else if (e.key === "/" || e.key === ".") { e.preventDefault(); cycleAmmo(1); }
      else if (k === "u") selectAmmo(1, 0);
      else if (k === "i") selectAmmo(1, 1);
      else if (k === "o") selectAmmo(1, 2);
      else if (k === "p") selectAmmo(1, 3);
      else if (e.key === "6") spawnUnit(1, 0);
      else if (e.key === "7") spawnUnit(1, 1);
      else if (e.key === "8") spawnUnit(1, 2);
      else if (e.key === "9") spawnUnit(1, 3);
      else if (e.key === "0") spawnUnit(1, 4);
    }
  });

  window.addEventListener("keyup", e => { heldKeys.delete(e.key); });

  document.getElementById("menu-btn").addEventListener("click", openStartScreen);
  document.getElementById("banner-menu").addEventListener("click", openStartScreen);
  document.getElementById("play-now-btn").addEventListener("click", () => closeStartScreen(false));
  document.getElementById("start-customize-btn").addEventListener("click", () => closeStartScreen(true));

  document.getElementById("p1-clan-select").addEventListener("change", function () { sideClans[0] = this.value; resetMatch(); });
  document.getElementById("p2-clan-select").addEventListener("change", function () { sideClans[1] = this.value; resetMatch(); });
  document.getElementById("mode-btn").addEventListener("click", function () {
    if (!aiEnabled && !aiVsAi) {
      aiEnabled = true;
      aiVsAi = false;
      currentAI = window.AI_ORDER[0] || "balanced";
    } else if (aiEnabled && !aiVsAi) {
      const idxAI = window.AI_ORDER.indexOf(currentAI);
      if (idxAI + 1 < window.AI_ORDER.length) currentAI = window.AI_ORDER[idxAI + 1];
      else { aiVsAi = true; currentAI = "hard"; }
    } else {
      aiEnabled = false;
      aiVsAi = false;
    }
    this.textContent = aiVsAi ? `AI vs AI (${getAI(currentAI).name.split(" ")[0]})` : aiEnabled ? `1P: ${getAI(currentAI).name}` : "2P Local";
    syncBottomBarLayout();
  });
  document.getElementById("preset-select").addEventListener("change", function () { currentPreset = this.value; resetMatch(); });
  document.getElementById("map-select").addEventListener("change", function () { currentMap = this.value; resetMatch(); });
  document.getElementById("build-btn").addEventListener("click", function () {
    buildMode = !buildMode;
    this.textContent = buildMode ? "Done Rooms" : "Rooms";
    this.classList.toggle("active", buildMode);
    document.getElementById("build-bar").classList.toggle("hidden", !buildMode);
  });
  document.getElementById("help-btn").addEventListener("click", function () {
    const helpBar = document.getElementById("help-bar");
    const isHidden = helpBar.classList.toggle("hidden");
    this.classList.toggle("active", !isHidden);
  });
  document.getElementById("start-battle-btn").addEventListener("click", () => {
    buildMode = false;
    document.getElementById("build-btn").textContent = "Rooms";
    document.getElementById("build-btn").classList.remove("active");
    document.getElementById("build-bar").classList.add("hidden");
  });
  document.querySelectorAll(".b-tool").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".b-tool").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      buildTool = btn.dataset.btype;
    });
  });
  document.getElementById("sound-btn").addEventListener("click", function () {
    const on = SFX.toggle();
    this.textContent = on ? "SFX: ON" : "SFX: OFF";
    this.classList.toggle("on", on);
  });
  document.getElementById("reset-btn").addEventListener("click", resetMatch);
  document.getElementById("banner-restart").addEventListener("click", resetMatch);
  document.querySelectorAll(".ammo-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!aiVsAi) selectAmmo(parseInt(btn.dataset.side, 10), parseInt(btn.dataset.ammo, 10));
    });
  });
  document.querySelectorAll(".unit-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!aiVsAi) spawnUnit(parseInt(btn.dataset.side, 10), parseInt(btn.dataset.unit, 10));
    });
  });
  document.querySelectorAll(".hero-btn[data-side]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!aiVsAi && typeof triggerHeroMode === "function") {
        triggerHeroMode(parseInt(btn.dataset.side, 10));
      }
    });
  });
}