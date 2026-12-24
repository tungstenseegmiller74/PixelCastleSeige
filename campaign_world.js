window.CampaignWorld = (() => {
  const lastHitAreas = [];

  function drawPanel(ctx, x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  function renderStartScreen(ctx, w, h, mech) {
    drawPanel(ctx, 24, 20, w - 48, h - 40, "#131b2e", "#facc15");

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 18px monospace";
    ctx.fillText("ENTER YOUR PLAYER NAME", 44, 56);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "12px monospace";
    ctx.fillText("Each player name has separate gold, stages, clans & upgrades.", 44, 78);

    const displayName = mech.nameInput || "Click to Type Name";
    drawPanel(ctx, 44, 96, w - 190, 34, "#090d16", "#38bdf8");
    ctx.fillStyle = mech.nameInput ? "#f8fafc" : "#64748b";
    ctx.font = "bold 13px monospace";
    ctx.fillText(displayName, 54, 118);
    lastHitAreas.push({
      x: 44, y: 96, w: w - 190, h: 34,
      action: () => {
        const typed = window.prompt ? window.prompt("Enter Your Player Name:", mech.nameInput || "") : "";
        if (typed !== null) mech.nameInput = typed;
      }
    });

    drawPanel(ctx, w - 136, 96, 92, 34, "#15803d", "#4ade80");
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px monospace";
    ctx.fillText("CONTINUE", w - 122, 118);
    lastHitAreas.push({
      x: w - 136, y: 96, w: 92, h: 34,
      action: () => mech.submitPlayerName()
    });

    const savedNames = window.CampaignSave ? window.CampaignSave.listPlayers() : [];
    if (savedNames.length > 0) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "11px monospace";
      ctx.fillText("Saved Profiles: " + savedNames.join(", "), 44, 152);
    }

    if (mech.nameError) {
      ctx.fillStyle = "#f87171";
      ctx.font = "bold 12px monospace";
      ctx.fillText(mech.nameError, 44, 174);
    }
  }

  function renderWorldScreen(ctx, w, h, tick, mech) {
    const player = window.CampaignSave.getActivePlayer() || { name: "Player", gold: 0, unlockedClans: ["knights"] };
    const ranks = window.CampaignUpgrades.getRanks();
    const unlockedClans = window.getAvailableCampaignClans();

    ctx.fillStyle = "#0b1221";
    ctx.fillRect(0, 0, w, h);

    // Top HUD Bar
    drawPanel(ctx, 10, 8, w - 20, 32, "#172036", "#475569");
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 12px monospace";
    ctx.fillText(`PLAYER: ${player.name}`, 20, 28);
    ctx.fillStyle = "#facc15";
    ctx.fillText(`GOLD: ${player.gold}`, 210, 28);
    ctx.fillStyle = "#c084fc";
    ctx.fillText(`CLANS: ${unlockedClans.join(", ")}`, 335, 28);

    // Switch Player Button
    drawPanel(ctx, w - 125, 13, 105, 22, "#334155", "#94a3b8");
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 10px monospace";
    ctx.fillText("Switch Name", w - 114, 28);
    lastHitAreas.push({
      x: w - 125, y: 13, w: 105, h: 22,
      action: () => {
        window.CampaignSave.clearActivePlayer();
        mech.openNameScreen();
      }
    });

    // Left Column: 3 Kingdoms & Stages
    drawPanel(ctx, 10, 48, 360, h - 58, "#11192c", "#334155");
    mech.kingdoms.forEach((k, kIdx) => {
      const ky = 58 + kIdx * 68;
      const wonAll = mech.isKingdomWon(kIdx);
      ctx.fillStyle = wonAll ? "#4ade80" : "#fde047";
      ctx.font = "bold 12px monospace";
      ctx.fillText(`${k.name} (${k.clanId.toUpperCase()})${wonAll ? " [CLEARED]" : ""}`, 20, ky + 14);

      k.stages.forEach((st, sIdx) => {
        const bx = 20 + sIdx * 112;
        const by = ky + 22;
        const done = mech.isStageCompleted(kIdx, sIdx);
        const active = !mech.secretSelected && mech.selectedKingdom === kIdx && mech.selectedStage === sIdx;
        drawPanel(ctx, bx, by, 104, 34, active ? "#1e3a8a" : done ? "#14532d" : "#1e293b", active ? "#38bdf8" : done ? "#4ade80" : "#64748b");
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 10px monospace";
        ctx.fillText(st.name.slice(0, 13), bx + 6, by + 14);
        ctx.fillStyle = "#facc15";
        ctx.font = "9px monospace";
        ctx.fillText(done ? "DONE" : `+${st.goldReward}G`, bx + 6, by + 27);

        lastHitAreas.push({
          x: bx, y: by, w: 104, h: 34,
          action: () => mech.selectStage(kIdx, sIdx)
        });
      });
    });

    // King's Hill Skull (ONLY visible/active after all 3 kingdoms are won!)
    if (mech.isSecretSkullAvailable()) {
      const bob = Math.round(Math.sin((tick || 0) * 0.1) * 2);
      const skX = 305;
      const skY = 54 + bob;
      drawPanel(ctx, skX, skY, 56, 20, mech.secretSelected ? "#581c87" : "#2e1065", "#e879f9");
      ctx.fillStyle = "#f5d0fe";
      ctx.font = "bold 9px monospace";
      ctx.fillText(mech.isSecretSkullWon() ? "SKULL*" : "SKULL!", skX + 7, skY + 13);
      lastHitAreas.push({
        x: skX, y: skY, w: 56, h: 20,
        action: () => mech.selectSecretSkull()
      });
    }

    // Right Column: Upgrades + Clan Picker + Launch
    const rx = 380;
    const rw = w - rx - 10;
    drawPanel(ctx, rx, 48, rw, h - 58, "#11192c", "#334155");
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 12px monospace";
    ctx.fillText("CAMPAIGN UPGRADES", rx + 12, 68);

    ["hp", "atk", "spd"].forEach((stat, idx) => {
      const uy = 80 + idx * 38;
      const lv = ranks[stat] || 0;
      const cost = window.CampaignUpgrades.getCost(stat);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 11px monospace";
      ctx.fillText(`${stat.toUpperCase()} Lv.${lv}`, rx + 12, uy + 18);

      const label = cost === null ? "MAX" : `Buy (${cost}G)`;
      drawPanel(ctx, rx + 120, uy, rw - 134, 28, cost !== null && player.gold >= cost ? "#b45309" : "#1e293b", "#facc15");
      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 10px monospace";
      ctx.fillText(label, rx + 130, uy + 18);
      lastHitAreas.push({
        x: rx + 120, y: uy, w: rw - 134, h: 28,
        action: () => {
          window.CampaignUpgrades.buyUpgrade(stat);
        }
      });
    });

    // Unlocked Clan Selector
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 11px monospace";
    ctx.fillText("YOUR CLAN:", rx + 12, 206);
    unlockedClans.forEach((cid, idx) => {
      const cx = rx + 12 + (idx % 3) * 76;
      const cy = 214 + Math.floor(idx / 3) * 24;
      const selected = mech.selectedClan === cid;
      drawPanel(ctx, cx, cy, 70, 20, selected ? "#6b21a8" : "#1e293b", selected ? "#e9d5ff" : "#64748b");
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9px monospace";
      ctx.fillText(cid.toUpperCase(), cx + 5, cy + 13);
      lastHitAreas.push({
        x: cx, y: cy, w: 70, h: 20,
        action: () => {
          mech.selectedClan = cid;
        }
      });
    });

    // Launch Battle Button
    drawPanel(ctx, rx + 12, h - 52, rw - 24, 32, "#15803d", "#4ade80");
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px monospace";
    ctx.fillText("LAUNCH BATTLE", rx + 42, h - 32);
    lastHitAreas.push({
      x: rx + 12, y: h - 52, w: rw - 24, h: 32,
      action: () => {
        mech.confirmBattle(window._campaignBattleBridge || null);
      }
    });
  }

  function render(ctx, state = {}) {
    lastHitAreas.length = 0;
    const w = state.width || (ctx && ctx.canvas ? ctx.canvas.width : 640);
    const h = state.height || (ctx && ctx.canvas ? ctx.canvas.height : 280);
    const mech = window.CampaignMechanics;
    if (!ctx || !mech) return;

    if (mech.view === "battle" && state.units && window.CampaignUpgrades) {
      window.CampaignUpgrades.applyToBattleState({
        isCampaignBattle: true,
        units: state.units
      });
      return;
    }

    if (mech.view === "start" || !window.CampaignSave.hasActivePlayer()) {
      renderStartScreen(ctx, w, h, mech);
      return;
    }

    renderWorldScreen(ctx, w, h, state.tick || 0, mech);
  }

  function onClick(ev, canvasEl, state = {}) {
    if (!canvasEl) return false;
    const rect = canvasEl.getBoundingClientRect();
    const scaleX = canvasEl.width / Math.max(1, rect.width);
    const scaleY = canvasEl.height / Math.max(1, rect.height);
    const x = (ev.clientX - rect.left) * scaleX;
    const y = (ev.clientY - rect.top) * scaleY;

    for (let i = lastHitAreas.length - 1; i >= 0; i--) {
      const box = lastHitAreas[i];
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        box.action();
        render(canvasEl.getContext("2d"), {
          ...state,
          width: canvasEl.width,
          height: canvasEl.height
        });
        return true;
      }
    }
    return false;
  }

  return {
    render,
    onClick
  };
})();