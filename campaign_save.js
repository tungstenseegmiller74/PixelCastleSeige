window.CampaignSave = (() => {
  const STORAGE_KEY = "pixel_castle_siege_campaign_v1";
  let memoryStore = null;

  function createDefaultProfile(name) {
    return {
      name: String(name || "").trim(),
      gold: 120,
      completedStages: [],
      unlockedClans: ["knights"],
      upgrades: {
        hp: 0,
        atk: 0,
        spd: 0
      }
    };
  }

  function createDefaultState() {
    return {
      activePlayerName: null,
      players: {}
    };
  }

  function loadRaw() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            activePlayerName: parsed.activePlayerName || null,
            players: parsed.players && typeof parsed.players === "object" ? parsed.players : {}
          };
        }
      }
    } catch (_) {}

    if (memoryStore) return memoryStore;
    memoryStore = createDefaultState();
    return memoryStore;
  }

  function saveRaw(state) {
    memoryStore = state;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getActivePlayer() {
    const db = loadRaw();
    if (!db.activePlayerName) return null;
    const key = db.activePlayerName.toLowerCase();
    return db.players[key] || null;
  }

  function hasActivePlayer() {
    return Boolean(getActivePlayer());
  }

  function switchPlayer(rawName) {
    const clean = String(rawName || "").trim().slice(0, 20);
    if (!clean) return null;
    const db = loadRaw();
    const key = clean.toLowerCase();
    if (!db.players[key]) {
      db.players[key] = createDefaultProfile(clean);
    } else {
      db.players[key].name = clean;
      if (!Array.isArray(db.players[key].completedStages)) db.players[key].completedStages = [];
      if (!Array.isArray(db.players[key].unlockedClans) || db.players[key].unlockedClans.length === 0) {
        db.players[key].unlockedClans = ["knights"];
      }
      if (!db.players[key].upgrades || typeof db.players[key].upgrades !== "object") {
        db.players[key].upgrades = { hp: 0, atk: 0, spd: 0 };
      }
    }
    db.activePlayerName = clean;
    saveRaw(db);
    return db.players[key];
  }

  function clearActivePlayer() {
    const db = loadRaw();
    db.activePlayerName = null;
    saveRaw(db);
  }

  function listPlayers() {
    const db = loadRaw();
    return Object.values(db.players).map(p => p.name);
  }

  function updateActiveProfile(mutator) {
    const db = loadRaw();
    if (!db.activePlayerName) return null;
    const key = db.activePlayerName.toLowerCase();
    if (!db.players[key]) {
      db.players[key] = createDefaultProfile(db.activePlayerName);
    }
    mutator(db.players[key]);
    saveRaw(db);
    return db.players[key];
  }

  function unlockClan(clanId) {
    if (!clanId) return null;
    return updateActiveProfile(p => {
      if (!p.unlockedClans.includes(clanId)) {
        p.unlockedClans.push(clanId);
      }
    });
  }

  function markStageCompleted(stageKey, goldReward = 0) {
    return updateActiveProfile(p => {
      const firstTime = !p.completedStages.includes(stageKey);
      if (firstTime) {
        p.completedStages.push(stageKey);
        p.gold += goldReward;
      } else {
        p.gold += Math.max(10, Math.round(goldReward * 0.35));
      }
    });
  }

  return {
    getActivePlayer,
    hasActivePlayer,
    switchPlayer,
    clearActivePlayer,
    listPlayers,
    updateActiveProfile,
    unlockClan,
    markStageCompleted
  };
})();

window.getAvailableCampaignClans = function () {
  const player = window.CampaignSave && window.CampaignSave.getActivePlayer();
  if (!player) return ["knights"];
  const list = ["knights"];
  for (const c of player.unlockedClans || []) {
    if (!list.includes(c)) list.push(c);
  }
  return list;
};

window.isClanPlayable = function (clanId) {
  if (!clanId) return false;
  if (!window.CampaignSave || !window.CampaignSave.hasActivePlayer()) return true;
  return window.getAvailableCampaignClans().includes(clanId);
};