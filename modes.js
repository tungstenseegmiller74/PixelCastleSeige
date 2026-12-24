window.MODE_REGISTRY = {};
window.MODE_ORDER = [];

function registerMode(modeDef) {
  window.MODE_REGISTRY[modeDef.id] = modeDef;
  if (!window.MODE_ORDER.includes(modeDef.id)) {
    window.MODE_ORDER.push(modeDef.id);
  }
}

function getMode(modeId) {
  return window.MODE_REGISTRY[modeId] || window.MODE_REGISTRY[window.MODE_ORDER[0]];
}

// 1. STANDARD SIEGE
registerMode({
  id: "standard",
  name: "Standard Siege",
  desc: "Classic siege! Destroy all 9 enemy rooms, drop wall to 20%, or capture the Royal Flag.",
  onMatchStart(api) {},
  onTick(api) {},
  checkWin(api, bPct, rPct) {
    if (api.teams[0].aliveRooms <= 0) return { winner: 1, reason: "All Blue Castle Rooms Destroyed!" };
    if (api.teams[1].aliveRooms <= 0) return { winner: 0, reason: "All Red Castle Rooms Destroyed!" };
    if (bPct <= 20) return { winner: 1, reason: "Blue Castle Reduced to Rubble!" };
    if (rPct <= 20) return { winner: 0, reason: "Red Castle Reduced to Rubble!" };
    return null;
  }
});

// 2. SUDDEN DEATH
registerMode({
  id: "suddendeath",
  name: "Sudden Death",
  desc: "3x Food speed and extra starting Food! First castle to lose 4 rooms or drop to 55% wall loses.",
  onMatchStart(api) {
    api.teams[0].food = 65;
    api.teams[1].food = 65;
  },
  onTick(api) {
    api.teams[0].food = Math.min(api.teams[0].maxFood, api.teams[0].food + api.teams[0].foodRate * 1.6);
    api.teams[1].food = Math.min(api.teams[1].maxFood, api.teams[1].food + api.teams[1].foodRate * 1.6);
  },
  checkWin(api, bPct, rPct) {
    if (api.teams[0].aliveRooms <= 5) return { winner: 1, reason: "Blue Lost 4 Rooms in Sudden Death!" };
    if (api.teams[1].aliveRooms <= 5) return { winner: 0, reason: "Red Lost 4 Rooms in Sudden Death!" };
    if (bPct <= 55) return { winner: 1, reason: "Blue Wall Breached in Sudden Death!" };
    if (rPct <= 55) return { winner: 0, reason: "Red Wall Breached in Sudden Death!" };
    return null;
  }
});

// 3. BOSS RUSH
registerMode({
  id: "bossrush",
  name: "Boss Rush",
  desc: "Massive Food generation and starting rations — unleash Golems, Berserkers, Hydras, and Shoguns!",
  onMatchStart(api) {
    api.teams[0].food = 70;
    api.teams[1].food = 70;
  },
  onTick(api) {
    api.teams[0].food = Math.min(api.teams[0].maxFood, api.teams[0].food + 0.08);
    api.teams[1].food = Math.min(api.teams[1].maxFood, api.teams[1].food + 0.08);
  },
  checkWin(api, bPct, rPct) {
    if (api.teams[0].aliveRooms <= 0) return { winner: 1, reason: "All Blue Castle Rooms Destroyed!" };
    if (api.teams[1].aliveRooms <= 0) return { winner: 0, reason: "All Red Castle Rooms Destroyed!" };
    if (bPct <= 20) return { winner: 1, reason: "Blue Castle Reduced to Rubble!" };
    if (rPct <= 20) return { winner: 0, reason: "Red Castle Reduced to Rubble!" };
    return null;
  }
});

// Populate Start Screen Selectors & Bind Live Updates
function populateStartScreen(api) {
  const modeSel = document.getElementById("start-mode-select");
  const mapSel = document.getElementById("start-map-select");
  const p1Sel = document.getElementById("start-p1-clan");
  const p2Sel = document.getElementById("start-p2-clan");
  const aiSel = document.getElementById("start-ai-select");
  const descEl = document.getElementById("start-mode-desc");

  if (!modeSel) return;

  modeSel.innerHTML = "";
  for (const id of window.MODE_ORDER) {
    const m = window.MODE_REGISTRY[id];
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = m.name;
    modeSel.appendChild(opt);
  }
  modeSel.value = api.currentMode;

  mapSel.innerHTML = "";
  for (const id of window.MAP_ORDER) {
    const m = window.MAP_REGISTRY[id];
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = m.name;
    mapSel.appendChild(opt);
  }
  mapSel.value = api.currentMap;

  p1Sel.innerHTML = "";
  p2Sel.innerHTML = "";

  const hasActiveCampaignPlayer = Boolean(
    window.CampaignSave &&
    typeof window.CampaignSave.hasActivePlayer === "function" &&
    window.CampaignSave.hasActivePlayer() &&
    typeof window.isClanPlayable === "function"
  );

  const p1AllowedIds = hasActiveCampaignPlayer
    ? window.CLAN_ORDER.filter(id => window.isClanPlayable(id))
    : window.CLAN_ORDER.slice();

  const finalP1Ids = p1AllowedIds.length > 0 ? p1AllowedIds : window.CLAN_ORDER.slice();

  for (const id of finalP1Ids) {
    const c = window.CLAN_REGISTRY[id];
    if (!c) continue;
    const o1 = document.createElement("option");
    o1.value = id;
    o1.textContent = c.name;
    p1Sel.appendChild(o1);
  }

  for (const id of window.CLAN_ORDER) {
    const c = window.CLAN_REGISTRY[id];
    if (!c) continue;
    const o2 = document.createElement("option");
    o2.value = id;
    o2.textContent = c.name;
    p2Sel.appendChild(o2);
  }

  if (!finalP1Ids.includes(api.sideClans[0])) {
    api.setClan(0, finalP1Ids[0]);
  }
  p1Sel.value = api.sideClans[0];
  p2Sel.value = api.sideClans[1];

  aiSel.innerHTML = `<option value="2p">2 Players (Local Keyboard / Touch)</option>`;
  for (const id of window.AI_ORDER) {
    const a = window.AI_REGISTRY[id];
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = "1P vs " + a.name;
    aiSel.appendChild(opt);
  }
  aiSel.innerHTML += `
    <option value="aivai-balanced">AI vs AI: Commander Bots (Spectate)</option>
    <option value="aivai-hard">AI vs AI: Warlord Bots (Spectate)</option>
    <option value="aivai-rusher">AI vs AI: Rush Tacticians (Spectate)</option>
    <option value="aivai-impossible">AI vs AI: Impossible Bots (Spectate)</option>
  `;

  if (api.aiVsAi) aiSel.value = "aivai-" + api.currentAI;
  else aiSel.value = api.aiEnabled ? api.currentAI : "2p";

  function refreshDesc() {
    const m = getMode(modeSel.value);
    descEl.textContent = m.desc;
  }
  refreshDesc();

  modeSel.onchange = () => {
    refreshDesc();
    api.setMode(modeSel.value);
  };
  mapSel.onchange = () => {
    const topMap = document.getElementById("map-select");
    if (topMap) topMap.value = mapSel.value;
    api.setMap(mapSel.value);
  };
  p1Sel.onchange = () => {
    const topP1 = document.getElementById("p1-clan-select");
    if (topP1) topP1.value = p1Sel.value;
    api.setClan(0, p1Sel.value);
  };
  p2Sel.onchange = () => {
    const topP2 = document.getElementById("p2-clan-select");
    if (topP2) topP2.value = p2Sel.value;
    api.setClan(1, p2Sel.value);
  };
  aiSel.onchange = () => {
    api.setOpponent(aiSel.value);
  };
}