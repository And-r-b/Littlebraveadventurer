/* Towns and the World — load as a classic deferred script after main.js. */
(() => {
  "use strict";
  const game = document.getElementById("gameContent");
  const opener = document.getElementById("openAreaMonsterBtn");
  if (!game || !opener || typeof applySelectedMonster !== "function") return;

  const town = "Hearthcross";
  let inTown = false;
  const destinations = [
    { name: town, x: 48, y: 53, emblem: "⌂", terrain: "Safe haven" },
    { name: "Cave", x: 20, y: 71, emblem: "◒", terrain: "Slime" },
    { name: "Forest", x: 24, y: 24, emblem: "♠", terrain: "Wolf" },
    { name: "Goblin Camp", x: 73, y: 79, emblem: "⚑", terrain: "Goblin" },
    { name: "Orc Camp", x: 81, y: 43, emblem: "⚑", terrain: "Orc" },
    { name: "Field Overlook", x: 67, y: 17, emblem: "★", terrain: "Angus" }
  ];

  const dialog = document.createElement("dialog");
  dialog.id = "townsWorldMap";
  dialog.setAttribute("aria-labelledby", "wm-title");
  dialog.innerHTML = '<header class="wm-header"><div><p class="wm-kicker">LITTLE BRAVE ADVENTURER</p><h2 id="wm-title">Towns and the World</h2></div><button class="wm-close" type="button" aria-label="Close world map">×</button></header>' +
    '<div class="wm-map" aria-label="Travel destinations"><svg class="wm-landscape" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><pattern id="wm-grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M 48 0 H 0 V 48" fill="none" stroke="#705c39" opacity=".13"/></pattern>' +
    '<g id="wm-tree"><path d="M0 1 -13 22h7l-12 17h14v8h8v-8h14L6 22h7z" fill="#67754d" stroke="#465735" stroke-width="2"/></g>' +
    '<g id="wm-peak"><path d="M0 0 -30 55h60z" fill="#bca477" stroke="#806c47" stroke-width="3"/><path d="M0 0 -10 18 -3 15 4 22 11 19z" fill="#f5dfab"/></g></defs>' +
    '<rect width="1000" height="620" fill="url(#wm-grid)"/>' +
    '<path d="M25 62Q147 3 287 54T405 135Q354 216 225 218T38 169Z" fill="#859160" opacity=".36"/>' +
    '<path d="M537 476Q653 425 780 461T975 560L975 620H553Z" fill="#ab9762" opacity=".38"/>' +
    '<path d="M401 -20C360 62 475 122 410 195S342 305 383 366 306 456 337 517 408 590 354 650" fill="none" stroke="#776a49" opacity=".38" stroke-width="27"/>' +
    '<path d="M401 -20C360 62 475 122 410 195S342 305 383 366 306 456 337 517 408 590 354 650" fill="none" stroke="#8ba397" stroke-width="20"/>' +
    '<path d="M480 329Q352 279 240 149 M480 329Q325 352 200 440 M480 329Q559 205 670 105 M480 329Q658 327 810 267 M480 329Q570 445 730 490" fill="none" stroke="#775430" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 12"/>' +
    '<use href="#wm-tree" x="86" y="98"/><use href="#wm-tree" x="120" y="138"/><use href="#wm-tree" x="168" y="58"/><use href="#wm-tree" x="235" y="65"/><use href="#wm-tree" x="299" y="108"/><use href="#wm-tree" x="550" y="404"/><use href="#wm-tree" x="588" y="423"/><use href="#wm-tree" x="897" y="389"/>' +
    '<use href="#wm-peak" x="75" y="356"/><use href="#wm-peak" x="121" y="378"/><use href="#wm-peak" x="785" y="29"/><use href="#wm-peak" x="826" y="46"/><use href="#wm-peak" x="878" y="25"/><use href="#wm-peak" x="915" y="50"/>' +
    '<g transform="translate(914 531)" fill="none" stroke="#80603b" opacity=".65"><circle r="29"/><path d="M0 -39 7 -8 39 0 7 8 0 39 -7 8 -39 0 -7 -8Z"/><circle r="3" fill="#80603b"/></g></svg></div>' +
    '<footer class="wm-footer">Choose a destination to travel. Battles only start when you press Fight Monster.</footer>';
  document.body.append(dialog);

  const scene = document.createElement("section");
  scene.id = "townsWorldTown";
  scene.hidden = true;
  scene.setAttribute("aria-labelledby", "wm-town-title");
  scene.innerHTML = '<div class="wm-town-card"><p class="wm-kicker">SAFE HAVEN</p><h2 id="wm-town-title" tabindex="-1">Hearthcross</h2><p>A quiet crossroads town. Rest at the inn before your next adventure.</p><button type="button" class="wm-rest">Rest at the Inn</button><p class="wm-rest-note" role="status"></p></div>';
  game.insertBefore(scene, document.getElementById("fightBtn"));

  const map = dialog.querySelector(".wm-map");
  const close = dialog.querySelector(".wm-close");
  const townTitle = scene.querySelector("#wm-town-title");
  const notice = scene.querySelector(".wm-rest-note");
  const rest = scene.querySelector(".wm-rest");
  let focusAfterClose;

  const pins = destinations.map((entry) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "wm-pin" + (entry.name === town ? " wm-pin-town" : "");
    pin.style.left = entry.x + "%";
    pin.style.top = entry.y + "%";
    pin.setAttribute("aria-label", entry.name + " — " + entry.terrain);
    const emblem = document.createElement("span");
    emblem.className = "wm-emblem";
    emblem.setAttribute("aria-hidden", "true");
    emblem.textContent = entry.emblem;
    const label = document.createElement("span");
    label.className = "wm-pin-label";
    label.textContent = entry.name;
    pin.append(emblem, label);
    pin.addEventListener("click", () => travel(entry.name));
    map.append(pin);
    return { pin, name: entry.name };
  });

  function openMap(event) {
    // Replace the old modal's click handler without changing main.js.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (isFighting || dialog.open) return;
    for (const { pin, name } of pins) {
      if (name === (inTown ? town : selectedArea)) pin.setAttribute("aria-current", "location");
      else pin.removeAttribute("aria-current");
    }
    focusAfterClose = opener;
    dialog.showModal();
    close.focus();
  }

  function travel(area) {
    if (isFighting) return;
    if (area === town) {
      inTown = true;
      scene.hidden = false;
      game.classList.add("wm-in-town");
      document.getElementById("currentArea").textContent = "Area: " + town;
      document.getElementById("currentMonster").textContent = "Safe haven";
      notice.textContent = "";
      focusAfterClose = townTitle;
      dialog.close();
      return;
    }

    const name = AREA_DEFS[area]?.[0];
    if (!name || !monsterDataMap[name]) return;
    inTown = false;
    scene.hidden = true;
    game.classList.remove("wm-in-town");
    selectedArea = area;
    const legacySelect = document.getElementById("monsterSelect");
    if (legacySelect) legacySelect.value = name;
    applySelectedMonster(name);
    try {
      localStorage.setItem("selectedArea", area);
      localStorage.setItem("selectedMonster", name);
    } catch {}
    focusAfterClose = opener;
    dialog.close();
  }

  rest.addEventListener("click", async () => {
    if (!inTown || isFighting || rest.disabled) return;
    if (playerHP >= 100) {
      notice.textContent = "You're already fully rested.";
      return;
    }

    playerHP = 100;
    resetPlayerBar(playerHP);
    rest.disabled = true;
    notice.textContent = "You're rested. HP restored to 100.";
    try {
      await saveGameData();
    } catch {
      notice.textContent = "HP restored, but the game couldn't save.";
    } finally {
      rest.disabled = false;
    }
  });

  opener.textContent = "World Map";
  opener.setAttribute("aria-haspopup", "dialog");
  opener.setAttribute("aria-controls", dialog.id);
  opener.addEventListener("click", openMap, true);
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => focusAfterClose?.focus());
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !dialog.open) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dialog.close();
  }, true);
})();
