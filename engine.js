const canvas = document.getElementById("siegeCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const GROUND_Y = 138;

const EMPTY = 0;
const DIRT = 1;
const GRASS = 2;
const B_STONE = 3;
const B_WOOD = 4;
const B_ROOF = 8;
const R_STONE = 9;
const R_WOOD = 10;
const R_ROOF = 14;
const RUBBLE = 15;
const FIRE = 16;
const SMOKE = 17;
const B_BACK = 19;
const R_BACK = 20;
const STONE_DARK = 21;
const BRIDGE = 22;
const TORCH = 23;
const MAP_STONE = 24;

const grid = new Uint8Array(W * H);
const colorVar = new Uint8Array(W * H);
const updated = new Uint8Array(W * H);
const imgData = ctx.createImageData(W, H);

window.addEventListener("error", e => {
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#facc15";
  ctx.font = "bold 10px monospace";
  ctx.fillText("JS ERROR: " + (e.message || "Check files"), 8, 24);
  ctx.fillStyle = "#94a3b8";
  ctx.fillText((e.filename || "").split("/").pop() + " line " + e.lineno, 8, 40);
});

let aiEnabled = false;
let aiVsAi = false;
let currentAI = "balanced";
let currentMode = "standard";
let onStartScreen = true;
let buildMode = false;
let buildTool = "room-0";
let currentPreset = "keep";
let currentMap = "bridge";
let gameOver = false;
let frameCount = 0;
let sideClans = ["knights", "samurai"];

window._activeCampaignBattle = window._activeCampaignBattle || false;
window._activeCampaignSecret = window._activeCampaignSecret || false;

const towers = [
  { side: 0, x: 75, y: GROUND_Y - 27, angle: -0.45, power: 6.2, ammo: 0, cooldown: 0, maxCooldown: 24 },
  { side: 1, x: W - 75, y: GROUND_Y - 27, angle: Math.PI + 0.45, power: 6.2, ammo: 0, cooldown: 0, maxCooldown: 24 }
];

const gates = [
  { side: 0, x: 75, hp: 145, maxHp: 145, hitFlash: 0 },
  { side: 1, x: W - 75, hp: 145, maxHp: 145, hitFlash: 0 }
];

const flags = [
  { side: 0, homeX: 63, homeY: GROUND_Y - 12, x: 63, y: GROUND_Y - 12, carrier: null },
  { side: 1, homeX: W - 63, homeY: GROUND_Y - 12, x: W - 63, y: GROUND_Y - 12, carrier: null }
];

const teams = [
  { gold: 65, food: 55, maxFood: 150, foodRate: 0, goldRate: 0, maxMen: 18, aliveRooms: 9, initBlocks: 1, blocks: 1 },
  { gold: 65, food: 55, maxFood: 150, foodRate: 0, goldRate: 0, maxMen: 18, aliveRooms: 9, initBlocks: 1, blocks: 1 }
];

let castleSlots = [];
let projectiles = [];
let units = [];
let puffs = [];
const heldKeys = new Set();

const DEFAULT_AMMO = [
  { name: "Bolt",    cd: 24,  speedMult: 1.16, dmg: 24, blastR: 2, fire: false, count: 1, style: "bolt" },
  { name: "Fire",    cd: 68,  speedMult: 1.03, dmg: 22, blastR: 3, fire: true,  count: 1, style: "fire" },
  { name: "Boulder", cd: 105, speedMult: 0.90, dmg: 54, blastR: 5, fire: false, count: 1, style: "boulder" },
  { name: "Volley",  cd: 92,  speedMult: 1.03, dmg: 14, blastR: 2, fire: false, count: 3, style: "bolt" }
];

function getClanAmmoList(side) {
  const clan = getClan(sideClans[side]);
  return (clan && clan.ammo && clan.ammo.length === 4) ? clan.ammo : DEFAULT_AMMO;
}

function getUnitSpec(side, typeIdx) {
  return getClan(sideClans[side]).units[typeIdx];
}

function getTeamColors(side) {
  return getClan(sideClans[side]).colors(side);
}

function idx(x, y) { return y * W + x; }
function inBounds(x, y) { return x >= 0 && x < W && y >= 0 && y < H; }

function setCell(x, y, el) {
  if (!inBounds(x, y)) return;
  const i = idx(x, y);
  grid[i] = el;
  colorVar[i] = Math.floor(Math.random() * 255);
}

function fillRect(x1, y1, w, h, el) {
  for (let y = y1; y < y1 + h; y++) {
    for (let x = x1; x < x1 + w; x++) {
      setCell(x, y, el);
    }
  }
}

function drawCrenellations(x1, y, width, el) {
  for (let dx = 0; dx < width; dx += 4) {
    setCell(x1 + dx, y, el);
    setCell(x1 + dx + 1, y, el);
    setCell(x1 + dx, y - 1, el);
    setCell(x1 + dx + 1, y - 1, el);
  }
}

function drawPointedRoof(centerX, baseY, halfWidth, height, el) {
  for (let dy = 0; dy < height; dy++) {
    const span = Math.max(0, Math.round(halfWidth * (1 - dy / height)));
    for (let dx = -span; dx <= span; dx++) {
      setCell(centerX + dx, baseY - dy, el);
    }
  }
}

function isBlueBlock(el) { return el === B_STONE || el === B_WOOD || el === B_ROOF; }
function isRedBlock(el)  { return el === R_STONE || el === R_WOOD || el === R_ROOF; }
function isSolidTerrain(el) {
  return el === DIRT || el === GRASS || el === BRIDGE || el === MAP_STONE || isBlueBlock(el) || isRedBlock(el);
}

function getGroundSurfaceY(x) {
  const gx = Math.max(0, Math.min(W - 1, Math.round(x)));
  for (let y = GROUND_Y - 35; y <= GROUND_Y; y++) {
    const el = grid[idx(gx, y)];
    if (el === DIRT || el === GRASS || el === BRIDGE) return y - 1;
  }
  return GROUND_Y - 1;
}

function addPuff(x, y, color) {
  puffs.push({ x, y, life: 16, color });
}

function drawUnitHpBar(ux, topY, hp, maxHp, barColor) {
  const w = 10;
  const x = ux - 5;
  ctx.fillStyle = "#090d16";
  ctx.fillRect(x - 1, topY - 1, w + 2, 4);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(x, topY, w, 2);
  ctx.fillStyle = barColor;
  ctx.fillRect(x, topY, Math.max(1, Math.round((hp / maxHp) * w)), 2);
}

function getSharedApi() {
  return {
    W, H, GROUND_Y, EMPTY, DIRT, GRASS, B_STONE, B_WOOD, B_ROOF, R_STONE, R_WOOD, R_ROOF,
    RUBBLE, FIRE, SMOKE, B_BACK, R_BACK, STONE_DARK, BRIDGE, TORCH, MAP_STONE,
    grid, updated, idx, inBounds, setCell, fillRect, drawCrenellations, drawPointedRoof,
    clearCastleSlots() { colorVar.fill(0); castleSlots = []; },
    addCastleSlot(slot) { castleSlots.push(slot); },
    SFX, towers, gates, flags, teams, units, projectiles, castleSlots, sideClans, get frameCount() { return frameCount; },
    get currentMode() { return currentMode; }, get currentMap() { return currentMap; },
    get aiEnabled() { return aiEnabled; }, get aiVsAi() { return aiVsAi; }, get currentAI() { return currentAI; },
    get isCampaignBattle() { return Boolean(window._activeCampaignBattle); },
    getClan, getUnitSpec, selectAmmo, fireCrossbow, spawnUnit, isTroopAvailable, damageRoomSlot, addPuff,
    spawnFirePool(x, y, count) { PhysicsEngine.spawnFirePool(getSharedApi(), x, y, count); },
    setMode(m) { currentMode = m; resetMatch(); },
    setMap(m) { currentMap = m; resetMatch(); },
    setClan(side, c) { sideClans[side] = c; resetMatch(); },
    setOpponent(val) {
      if (val === "2p") { aiEnabled = false; aiVsAi = false; }
      else if (val.startsWith("aivai-")) {
        aiEnabled = true;
        aiVsAi = true;
        currentAI = val.replace("aivai-", "");
      } else {
        aiEnabled = true;
        aiVsAi = false;
        currentAI = val;
      }
      const btn = document.getElementById("mode-btn");
      if (btn) btn.textContent = aiVsAi ? `AI vs AI (${getAI(currentAI).name.split(" ")[0]})` : aiEnabled ? `1P: ${getAI(currentAI).name}` : "2P Local";
    }
  };
}

function buildCastlePreset(preset) {
  CastleArchitecture.build(getSharedApi(), preset);
  recountCastleStats(true);
  syncClanUI();
  syncUnitButtons();
}

function recountCastleStats(setInitial) {
  let bBlocks = 0, rBlocks = 0;
  for (let i = 0; i < grid.length; i++) {
    const el = grid[i];
    if (isBlueBlock(el)) bBlocks++;
    else if (isRedBlock(el)) rBlocks++;
  }
  teams[0].blocks = bBlocks;
  teams[1].blocks = rBlocks;
  if (setInitial) {
    teams[0].initBlocks = Math.max(1, bBlocks);
    teams[1].initBlocks = Math.max(1, rBlocks);
  }

  for (let side = 0; side < 2; side++) {
    let foodBarrels = 0, goldChests = 0, menScrolls = 0, aliveCount = 0;
    for (const s of castleSlots) {
      if (s.side !== side || !s.alive) continue;
      aliveCount++;
      if (s.kind === "food") foodBarrels++;
      else if (s.kind === "gold") goldChests++;
      else if (s.kind === "men") menScrolls++;
    }
    const foodMult = (getClan(sideClans[side]).bonus || {}).foodRateMult || 1.0;
    teams[side].aliveRooms = aliveCount;
    teams[side].foodRate = (0.008 + foodBarrels * 0.027) * foodMult;
    teams[side].goldRate = goldChests * 0.010;
    teams[side].maxMen = 6 + menScrolls * 6;
  }
}

function getActiveFieldMen(side) {
  let used = 0;
  for (const u of units) {
    if (u.side === side) used += getUnitSpec(side, u.type).men;
  }
  return used;
}

function hasLivingTroopRoom(side, typeIdx) {
  return castleSlots.some(s => s.side === side && s.alive && s.kind === "troop" && s.unitType === typeIdx);
}

function isTroopAvailable(side, typeIdx) {
  if (!hasLivingTroopRoom(side, typeIdx)) return false;
  const spec = getUnitSpec(side, typeIdx);
  return (getActiveFieldMen(side) + spec.men) <= teams[side].maxMen;
}

function startCampaignBattle(cfg) {
  if (!cfg) return;
  window._activeCampaignBattle = true;
  window._activeCampaignSecret = Boolean(cfg.isSecret);
  if (cfg.mapId && window.MAP_REGISTRY && window.MAP_REGISTRY[cfg.mapId]) {
    currentMap = cfg.mapId;
  }
  if (cfg.preset) {
    currentPreset = cfg.preset;
  }
  if (cfg.playerClan && window.CLAN_REGISTRY && window.CLAN_REGISTRY[cfg.playerClan]) {
    sideClans[0] = cfg.playerClan;
  }
  if (cfg.enemyClan && window.CLAN_REGISTRY && window.CLAN_REGISTRY[cfg.enemyClan]) {
    sideClans[1] = cfg.enemyClan;
  }
  aiEnabled = true;
  aiVsAi = false;
  onStartScreen = false;
  buildMode = false;

  const startEl = document.getElementById("start-screen");
  if (startEl) startEl.classList.add("hidden");
  const campOverlay = document.getElementById("campaign-overlay");
  if (campOverlay) {
    campOverlay.classList.add("hidden");
    campOverlay.style.display = "none";
  }
  const buildBar = document.getElementById("build-bar");
  if (buildBar) buildBar.classList.add("hidden");

  if (typeof populateClanDropdowns === "function") populateClanDropdowns();
  if (typeof populateMapDropdown === "function") populateMapDropdown();
  resetMatch(true);
  if (typeof syncBottomBarLayout === "function") syncBottomBarLayout();
}

window.startCampaignBattle = startCampaignBattle;

function resetMatch(keepCampaignFlag = false) {
  if (!keepCampaignFlag) {
    window._activeCampaignBattle = false;
    window._activeCampaignSecret = false;
  }

  if (
    window.CampaignSave &&
    typeof window.CampaignSave.hasActivePlayer === "function" &&
    window.CampaignSave.hasActivePlayer() &&
    typeof window.isClanPlayable === "function" &&
    !window.isClanPlayable(sideClans[0])
  ) {
    const allowed = typeof window.getAvailableCampaignClans === "function" ? window.getAvailableCampaignClans() : [];
    sideClans[0] = allowed.find(id => window.CLAN_REGISTRY && window.CLAN_REGISTRY[id]) || window.CLAN_ORDER[0];
  }

  gameOver = false;
  projectiles = [];
  units = [];
  puffs = [];

  teams[0] = { gold: 65, food: 55, maxFood: 150, foodRate: 0, goldRate: 0, maxMen: 18, aliveRooms: 9, initBlocks: 1, blocks: 1 };
  teams[1] = { gold: 65, food: 55, maxFood: 150, foodRate: 0, goldRate: 0, maxMen: 18, aliveRooms: 9, initBlocks: 1, blocks: 1 };

  gates[0] = { side: 0, x: 75, hp: 145, maxHp: 145, hitFlash: 0 };
  gates[1] = { side: 1, x: W - 75, hp: 145, maxHp: 145, hitFlash: 0 };

  flags[0] = { side: 0, homeX: 63, homeY: GROUND_Y - 12, x: 63, y: GROUND_Y - 12, carrier: null };
  flags[1] = { side: 1, homeX: W - 63, homeY: GROUND_Y - 12, x: W - 63, y: GROUND_Y - 12, carrier: null };

  towers[0].angle = -0.45;
  towers[0].power = 6.2;
  towers[0].cooldown = 0;
  towers[0].maxCooldown = 24;
  towers[1].angle = Math.PI + 0.45;
  towers[1].power = 6.2;
  towers[1].cooldown = 0;
  towers[1].maxCooldown = 24;

  document.getElementById("banner").classList.add("hidden");
  buildCastlePreset(currentPreset);
  getMode(currentMode).onMatchStart(getSharedApi());
}

function endMatch(winnerSide, reason) {
  if (gameOver) return;
  gameOver = true;
  SFX.chime();
  const banner = document.getElementById("banner");
  const title = document.getElementById("banner-title");
  const sub = document.getElementById("banner-sub");
  const clan = getClan(sideClans[winnerSide]);
  const tc = getTeamColors(winnerSide);
  title.textContent = clan.winTitle(winnerSide);
  title.style.color = tc.glow;
  let subText = reason;

  if (
    winnerSide === 0 &&
    window._activeCampaignBattle &&
    window.CampaignMechanics &&
    typeof window.CampaignMechanics.onBattleWin === "function"
  ) {
    const reward = window.CampaignMechanics.onBattleWin({
      isSecretKingsHillBattle: Boolean(window._activeCampaignSecret)
    });
    window._activeCampaignBattle = false;
    window._activeCampaignSecret = false;
    if (typeof populateClanDropdowns === "function") populateClanDropdowns();
    if (reward) {
      const unlockNote = reward.unlockedClan ? ` • Unlocked ${reward.unlockedClan.toUpperCase()}!` : "";
      subText = `${reason} (+${reward.gold || 0}G${unlockNote})`;
    }
  } else {
    window._activeCampaignBattle = false;
    window._activeCampaignSecret = false;
  }

  sub.textContent = subText;
  banner.classList.remove("hidden");
}

function loop() {
  frameCount++;
  if (!gameOver && !buildMode && !onStartScreen) {
    updateHeldTurretKeys();

    teams[0].food = Math.min(teams[0].maxFood, teams[0].food + teams[0].foodRate);
    teams[1].food = Math.min(teams[1].maxFood, teams[1].food + teams[1].foodRate);

    teams[0].gold += teams[0].goldRate;
    teams[1].gold += teams[1].goldRate;

    const api = getSharedApi();
    getMode(currentMode).onTick(api);
    const curMapObj = getMap(currentMap);
    if (typeof curMapObj.onTick === "function") curMapObj.onTick(api);
    PhysicsEngine.stepWorld(api);
    stepProjectiles();
    stepUnits();

    if (window._activeCampaignBattle && window.CampaignUpgrades && typeof window.CampaignUpgrades.applyToBattleState === "function") {
      window.CampaignUpgrades.applyToBattleState({ isCampaignBattle: true, units });
    }

    if (aiVsAi) {
      getAI(currentAI).step(api, 0);
      getAI(currentAI).step(api, 1);
    } else if (aiEnabled) {
      getAI(currentAI).step(api, 1);
    }
  }
  if (frameCount % 10 === 0) updateHUD();
  GameRenderer.render(ctx);
  requestAnimationFrame(loop);
}

function startEngine() {
  if (!window.CLAN_ORDER || window.CLAN_ORDER.length === 0) {
    setTimeout(startEngine, 50);
    return;
  }
  sideClans[0] = window.CLAN_ORDER[0];
  sideClans[1] = window.CLAN_REGISTRY["samurai"] ? "samurai" : (window.CLAN_ORDER[1] || window.CLAN_ORDER[0]);
  bindGameUI();
  populateClanDropdowns();
  populateMapDropdown();
  populateStartScreen(getSharedApi());
  resetMatch();
  requestAnimationFrame(loop);
}

startEngine();