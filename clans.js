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

  for (const id of window.CLAN_ORDER) {
    const c = window.CLAN_REGISTRY[id];
    const opt1 = document.createElement("option");
    opt1.value = id;
    opt1.textContent = `P1: ${c.name}`;
    p1Sel.appendChild(opt1);

    const opt2 = document.createElement("option");
    opt2.value = id;
    opt2.textContent = `P2: ${c.name}`;
    p2Sel.appendChild(opt2);
  }

  p1Sel.value = sideClans[0];
  p2Sel.value = sideClans[1];
}