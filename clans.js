window.CLAN_REGISTRY = {};
window.CLAN_ORDER = [];

function registerClan(clanDef) {
  window.CLAN_REGISTRY[clanDef.id] = clanDef;
  if (!window.CLAN_ORDER.includes(clanDef.id)) {
    window.CLAN_ORDER.push(clanDef.id);
  }
}

function getClan(clanId) {
  return window.CLAN_REGISTRY[clanId] || window.CLAN_REGISTRY[window.CLAN_ORDER[0]];
}

function populateClanDropdowns() {
  const p1Sel = document.getElementById("p1-clan-select");
  const p2Sel = document.getElementById("p2-clan-select");
  if (!p1Sel || !p2Sel) return;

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
    const opt1 = document.createElement("option");
    opt1.value = id;
    opt1.textContent = `P1: ${c.name}`;
    p1Sel.appendChild(opt1);
  }

  for (const id of window.CLAN_ORDER) {
    const c = window.CLAN_REGISTRY[id];
    if (!c) continue;
    const opt2 = document.createElement("option");
    opt2.value = id;
    opt2.textContent = `P2: ${c.name}`;
    p2Sel.appendChild(opt2);
  }

  if (typeof sideClans !== "undefined") {
    if (!finalP1Ids.includes(sideClans[0])) {
      sideClans[0] = finalP1Ids[0];
    }
    p1Sel.value = sideClans[0];
    p2Sel.value = sideClans[1];
  }
}