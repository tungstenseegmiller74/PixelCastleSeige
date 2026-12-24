window.CampaignMechanics = (() => {
  const KINGDOMS = [
    {
      id: "vikings",
      name: "Norse Fjords",
      clanId: "vikings",
      stages: [
        { id: "v0", name: "King's Hill", type: "field", mapId: "hill", preset: "keep", goldReward: 60 },
        { id: "v1", name: "Sunken Ruins", type: "field", mapId: "ruins", preset: "keep", goldReward: 80 },
        { id: "v2", name: "Frostpeak Glacier", type: "castle", mapId: "glacier", preset: "fortress", goldReward: 110 }
      ]
    },
    {
      id: "samurai",
      name: "Crimson Peaks",
      clanId: "samurai",
      stages: [
        { id: "s0", name: "River Bridge", type: "field", mapId: "bridge", preset: "keep", goldReward: 70 },
        { id: "s1", name: "Dragon's Caldera", type: "field", mapId: "volcano", preset: "keep", goldReward: 95 },
        { id: "s2", name: "Stormwatch Citadel", type: "castle", mapId: "storm", preset: "fortress", goldReward: 125 }
      ]
    },
    {
      id: "greeks",
      name: "Sunspire Lands",
      clanId: "greeks",
      stages: [
        { id: "g0", name: "Sunset Oasis", type: "field", mapId: "oasis", preset: "keep", goldReward: 85 },
        { id: "g1", name: "Shadowfen Swamp", type: "field", mapId: "swamp", preset: "keep", goldReward: 110 },
        { id: "g2", name: "Sunspire Colonnade", type: "castle", mapId: "pillars", preset: "fortress", goldReward: 145 }
      ]
    }
  ];

  const SECRET_SKULL = {
    kingdomId: "vikings",
    stageIdx: 0,
    mapId: "hill",
    enemyClanId: "undead",
    rewardClanId: "undead",
    goldReward: 200
  };

  const mechanics = {
    view: "start", // "start" | "world" | "battle"
    nameInput: "",
    nameError: "",
    selectedKingdom: 0,
    selectedStage: 0,
    selectedTerrain: "field",
    selectedClan: "knights",
    secretSelected: false,
    lastBannerText: "",
    kingdoms: KINGDOMS,
    secretSkull: SECRET_SKULL,

    openNameScreen() {
      const p = window.CampaignSave && window.CampaignSave.getActivePlayer();
      this.nameInput = p ? p.name : "";
      this.nameError = "";
      this.view = "start";
    },

    submitPlayerName(rawName) {
      const candidate = typeof rawName === "string" ? rawName : this.nameInput;
      const clean = String(candidate || "").trim();
      if (!clean) {
        this.nameError = "Please enter a player name first.";
        return null;
      }
      const player = window.CampaignSave.switchPlayer(clean);
      this.nameInput = player.name;
      this.nameError = "";
      this.view = "world";
      this.selectedClan = window.getAvailableCampaignClans()[0] || "knights";
      this.lastBannerText = `Welcome, ${player.name}!`;
      return player;
    },

    isStageCompleted(kingdomIdx, stageIdx) {
      const p = window.CampaignSave && window.CampaignSave.getActivePlayer();
      const k = KINGDOMS[kingdomIdx];
      const st = k && k.stages[stageIdx];
      if (!p || !k || !st) return false;
      return (p.completedStages || []).includes(`${k.id}:${stageIdx}`);
    },

    isKingdomWon(kingdomIdx) {
      const k = KINGDOMS[kingdomIdx];
      if (!k) return false;
      for (let i = 0; i < k.stages.length; i++) {
        if (!this.isStageCompleted(kingdomIdx, i)) return false;
      }
      return true;
    },

    areAllThreeKingdomsWon() {
      return this.isKingdomWon(0) && this.isKingdomWon(1) && this.isKingdomWon(2);
    },

    isSecretSkullAvailable() {
      return this.areAllThreeKingdomsWon();
    },

    isSecretSkullWon() {
      const p = window.CampaignSave && window.CampaignSave.getActivePlayer();
      if (!p) return false;
      return (p.completedStages || []).includes("secret:kings_hill_skull") ||
        (p.unlockedClans || []).includes(SECRET_SKULL.rewardClanId);
    },

    selectStage(kingdomIdx, stageIdx) {
      const k = KINGDOMS[kingdomIdx];
      const st = k && k.stages[stageIdx];
      if (!k || !st) return;
      this.secretSelected = false;
      this.selectedKingdom = kingdomIdx;
      this.selectedStage = stageIdx;
      this.selectedTerrain = st.type;
    },

    selectSecretSkull() {
      if (!this.isSecretSkullAvailable()) {
        this.lastBannerText = "Win all 3 kingdoms first to awaken the King's Hill skull!";
        return false;
      }
      this.secretSelected = true;
      this.selectedKingdom = 0;
      this.selectedStage = 0;
      this.selectedTerrain = "field";
      this.lastBannerText = "King's Hill Skull awakened! Face the Undead!";
      return true;
    },

    confirmBattle(battleState) {
      if (!window.CampaignSave || !window.CampaignSave.hasActivePlayer()) {
        this.openNameScreen();
        return null;
      }

      const unlocked = window.getAvailableCampaignClans();
      const chosenClan = unlocked.includes(this.selectedClan) ? this.selectedClan : unlocked[0];
      this.selectedClan = chosenClan;

      if (this.secretSelected) {
        if (!this.isSecretSkullAvailable()) {
          this.secretSelected = false;
          return null;
        }
        this.view = "battle";
        if (battleState) {
          battleState.isCampaignBattle = true;
          battleState.isSecretKingsHillBattle = true;
          battleState.selectedMapId = SECRET_SKULL.mapId;
          battleState.selectedPreset = "keep";
          battleState.playerClan = chosenClan;
          battleState.enemyClan = SECRET_SKULL.enemyClanId;
        }
        return {
          isSecret: true,
          mapId: SECRET_SKULL.mapId,
          preset: "keep",
          playerClan: chosenClan,
          enemyClan: SECRET_SKULL.enemyClanId
        };
      }

      const k = KINGDOMS[this.selectedKingdom] || KINGDOMS[0];
      const st = k.stages[this.selectedStage] || k.stages[0];
      this.view = "battle";
      if (battleState) {
        battleState.isCampaignBattle = true;
        battleState.isSecretKingsHillBattle = false;
        battleState.selectedMapId = st.mapId;
        battleState.selectedPreset = st.type === "castle" ? "fortress" : "keep";
        battleState.playerClan = chosenClan;
        battleState.enemyClan = k.clanId;
      }
      return {
        isSecret: false,
        kingdomId: k.id,
        stageIdx: this.selectedStage,
        mapId: st.mapId,
        preset: st.type === "castle" ? "fortress" : "keep",
        playerClan: chosenClan,
        enemyClan: k.clanId
      };
    },

    onBattleWin(opts = {}) {
      if (!window.CampaignSave || !window.CampaignSave.hasActivePlayer()) return null;

      if (opts.isSecretKingsHillBattle || this.secretSelected) {
        window.CampaignSave.markStageCompleted("secret:kings_hill_skull", SECRET_SKULL.goldReward);
        window.CampaignSave.unlockClan(SECRET_SKULL.rewardClanId);
        this.secretSelected = false;
        this.view = "world";
        this.lastBannerText = `Skull Victory! +${SECRET_SKULL.goldReward}G & UNDEAD CLAN UNLOCKED!`;
        return { unlockedClan: SECRET_SKULL.rewardClanId, gold: SECRET_SKULL.goldReward };
      }

      const k = KINGDOMS[this.selectedKingdom] || KINGDOMS[0];
      const st = k.stages[this.selectedStage] || k.stages[0];
      window.CampaignSave.markStageCompleted(`${k.id}:${this.selectedStage}`, st.goldReward);

      let newlyUnlocked = null;
      if (this.isKingdomWon(this.selectedKingdom)) {
        window.CampaignSave.unlockClan(k.clanId);
        newlyUnlocked = k.clanId;
      }

      this.view = "world";
      this.lastBannerText = newlyUnlocked
        ? `Victory at ${st.name}! +${st.goldReward}G & ${newlyUnlocked.toUpperCase()} clan unlocked!`
        : `Victory at ${st.name}! +${st.goldReward}G earned!`;

      return { unlockedClan: newlyUnlocked, gold: st.goldReward };
    }
  };

  return mechanics;
})();