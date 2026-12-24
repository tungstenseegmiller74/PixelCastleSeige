window.CampaignUpgrades = (() => {
  const COSTS = {
    hp: [40, 75, 120, 180, 260],
    atk: [45, 85, 135, 200, 290],
    spd: [35, 65, 105, 155, 225]
  };

  function getRanks() {
    const p = window.CampaignSave && window.CampaignSave.getActivePlayer();
    if (!p || !p.upgrades) return { hp: 0, atk: 0, spd: 0 };
    return {
      hp: p.upgrades.hp || 0,
      atk: p.upgrades.atk || 0,
      spd: p.upgrades.spd || 0
    };
  }

  function getCost(stat) {
    const ranks = getRanks();
    const lv = ranks[stat] || 0;
    const table = COSTS[stat] || COSTS.hp;
    return lv < table.length ? table[lv] : null;
  }

  function buyUpgrade(stat) {
    if (!["hp", "atk", "spd"].includes(stat)) return { ok: false, reason: "Invalid stat" };
    const player = window.CampaignSave && window.CampaignSave.getActivePlayer();
    if (!player) return { ok: false, reason: "No active player" };

    const cost = getCost(stat);
    if (cost === null) return { ok: false, reason: "Max level" };
    if (player.gold < cost) return { ok: false, reason: "Not enough gold" };

    window.CampaignSave.updateActiveProfile(p => {
      p.gold -= cost;
      p.upgrades[stat] = (p.upgrades[stat] || 0) + 1;
    });
    return { ok: true, cost };
  }

  function getMultipliers(roleOrType) {
    const r = getRanks();
    let roleHpBonus = 0;
    let roleAtkBonus = 0;
    let roleSpdBonus = 0;

    if (roleOrType === "hero") {
      roleHpBonus = r.hp * 0.03;
      roleAtkBonus = r.atk * 0.03;
      roleSpdBonus = r.spd * 0.02;
    } else if (roleOrType === "shield" || roleOrType === "golem" || roleOrType === 2 || roleOrType === 4) {
      roleHpBonus = r.hp * 0.02;
    } else if (roleOrType === "archer" || roleOrType === "ram" || roleOrType === 1 || roleOrType === 3) {
      roleAtkBonus = r.atk * 0.02;
      roleSpdBonus = r.spd * 0.02;
    }

    return {
      hpMult: 1 + r.hp * 0.14 + roleHpBonus,
      dmgMult: 1 + r.atk * 0.14 + roleAtkBonus,
      spdMult: 1 + r.spd * 0.08 + roleSpdBonus
    };
  }

  function applyToUnit(u) {
    if (!u || u.side !== 0 || u._campaignUpgraded) return u;
    const role = u.isHero ? "hero" : (u.role || u.type);
    const m = getMultipliers(role);

    if (typeof u.maxHp === "number") {
      u.maxHp = Math.round(u.maxHp * m.hpMult);
      u.hp = Math.round((typeof u.hp === "number" ? u.hp : u.maxHp) * m.hpMult);
    }
    if (typeof u.dmg === "number") {
      u.dmg = Math.round(u.dmg * m.dmgMult);
    }
    if (typeof u.gateDmg === "number") {
      u.gateDmg = Math.round(u.gateDmg * m.dmgMult);
    }
    if (typeof u.vx === "number") {
      u.vx = u.vx * m.spdMult;
    }
    u._hpMult = m.hpMult;
    u._dmgMult = m.dmgMult;
    u._spdMult = m.spdMult;
    u._campaignUpgraded = true;
    return u;
  }

  function applyToBattleState(battleState) {
    if (!battleState || !battleState.isCampaignBattle || !Array.isArray(battleState.units)) return;
    for (const u of battleState.units) {
      if (u && u.side === 0) applyToUnit(u);
    }
  }

  return {
    getRanks,
    getCost,
    buyUpgrade,
    getMultipliers,
    applyToUnit,
    applyToBattleState
  };
})();