/* Towns and the World — Mara's quest chain. Load after world-map.js. */
(() => {
  "use strict";

  const town = document.getElementById("townsWorldTown");
  const card = town?.querySelector(".wm-town-card");
  if (!card) return;

  // Keep order stable: saves store the number of completed quests.
  const quests = [
    {
      title: "A Sample from the Cave", item: "Slime Goo", reward: "Health Potion", qty: 1,
      offer: "Could you bring me a bit of Slime Goo from the cave? I'll give you a health potion for the trouble.",
      hint: "Take the west road to the Cave and fight a Slime."
    },
    {
      title: "A Warmer Inn", item: "Wolf Pelt", reward: "Health Potion", qty: 2,
      offer: "The nights are getting cold. A Wolf Pelt from the Forest would keep a guest bed warm.",
      hint: "Look for a Wolf in the Forest and bring me one pelt."
    },
    {
      title: "Trouble on the Trade Road", item: "Goblin Ear", reward: "Major Health Potion", qty: 1,
      offer: "A merchant saw goblins near the road. Could you check the camp and bring back a Goblin Ear as proof?",
      hint: "Go to Goblin Camp, defeat a Goblin and bring me one ear."
    }
  ];

  const KEY = "hearthcross.quest.caveGoo"; // Same key as the first version.
  const empty = () => ({ completed: 0, accepted: false });
  function decode(value) {
    if (value === "active") return { completed: 0, accepted: true };
    if (value === "complete") return { completed: 1, accepted: false };
    if (typeof value !== "string") return empty();
    const match = /^mara:(\d+):([01])$/.exec(value);
    if (!match || Number(match[1]) > quests.length) return empty();
    const completed = Number(match[1]);
    return { completed, accepted: completed < quests.length && match[2] === "1" };
  }

  let state = empty();
  let working = false;
  try { state = decode(localStorage.getItem(KEY)); } catch {}

  function encode() {
    if (!state.completed && !state.accepted) return undefined;
    if (!state.completed && state.accepted) return "active";
    if (state.completed === 1 && !state.accepted) return "complete";
    return "mara:" + state.completed + ":" + (state.accepted ? "1" : "0");
  }

  function remember() {
    try {
      const data = encode();
      if (data === undefined) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, data);
    } catch {}
  }

  const block = document.createElement("div");
  block.className = "hq-innkeeper";
  block.innerHTML =
    '<button class="hq-talk" type="button" aria-expanded="false" aria-controls="hq-dialogue">Talk to Mara, the Innkeeper</button>' +
    '<section id="hq-dialogue" aria-labelledby="hq-title" hidden><h3 id="hq-title"></h3>' +
    '<p class="hq-dialogue-line"></p><p class="hq-progress"></p><button class="hq-action" type="button"></button>' +
    '<p class="hq-feedback" role="status" aria-live="polite"></p></section>';
  card.append(block);

  const talk = block.querySelector(".hq-talk");
  const panel = block.querySelector("#hq-dialogue");
  const title = block.querySelector("#hq-title");
  const line = block.querySelector(".hq-dialogue-line");
  const progress = block.querySelector(".hq-progress");
  const action = block.querySelector(".hq-action");
  const feedback = block.querySelector(".hq-feedback");

  function itemCount(item) {
    const count = Number(inventory[item]);
    return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  }
  function rewardLabel(q) { return q.qty + " " + q.reward + (q.qty > 1 ? "s" : ""); }

  function render() {
    const q = quests[state.completed];
    const summary = state.completed + " / " + quests.length + " quests completed";
    action.hidden = !q;
    if (!q) {
      title.textContent = "Hearthcross Thanks You";
      line.textContent = "The inn is warmer and the traders are back on the road. You always have a place here.";
      progress.textContent = summary;
      action.disabled = true;
      return;
    }
    const count = Math.min(itemCount(q.item), 1);
    title.textContent = q.title;
    line.textContent = !state.accepted ? q.offer : count ? "That's just what I needed. Ready to hand it over?" : q.hint;
    progress.textContent = summary + " • " + (state.accepted ? q.item + ": " + count + " / 1" : "Bring: 1 " + q.item) + " • Reward: " + rewardLabel(q);
    action.textContent = state.accepted ? "Hand In " + q.item : "Accept Quest";
    action.disabled = working || (state.accepted && !count);
  }

  function closeDialogue() {
    panel.hidden = true;
    talk.setAttribute("aria-expanded", "false");
    feedback.textContent = "";
  }

  // Same interface and save field as the first version; main.js stays unchanged.
  window.hearthcrossQuest = {
    getStage: encode,
    restore: (value) => { state = decode(value); remember(); closeDialogue(); },
    reset: () => { state = empty(); remember(); closeDialogue(); }
  };

  talk.addEventListener("click", () => {
    if (!panel.hidden) { closeDialogue(); return; }
    feedback.textContent = "";
    render();
    panel.hidden = false;
    talk.setAttribute("aria-expanded", "true");
  });

  action.addEventListener("click", async () => {
    const q = quests[state.completed];
    if (working || town.hidden || panel.hidden || !q) return;
    const accepted = !state.accepted;
    if (!accepted && itemCount(q.item) < 1) return;
    feedback.textContent = "";
    working = true;
    try {
      if (accepted) {
        state.accepted = true;
      } else {
        inventory[q.item] = itemCount(q.item) - 1;
        inventory[q.reward] = itemCount(q.reward) + q.qty;
        state.completed++;
        state.accepted = false;
      }
      remember();
      render();
      await saveGameData();
      if (!accepted) updateInventory();
      if (!panel.hidden) feedback.textContent = accepted ? "Quest accepted." : "Received " + rewardLabel(q) + ".";
      if (!accepted && !panel.hidden) talk.focus();
    } catch (error) {
      console.warn("[Hearthcross] Quest save could not finish:", error);
      if (!panel.hidden) feedback.textContent = "The quest changed, but saving could not finish. Check your save.";
    } finally {
      working = false;
      render();
    }
  });

  new MutationObserver(() => { if (town.hidden) closeDialogue(); })
    .observe(town, { attributes: true, attributeFilter: ["hidden"] });
})();
