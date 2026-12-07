"use strict";

const door = byId("color-door");
const closeup = byId("door-closeup");
const prediction = byId("door-prediction");
const hotspots = Array.from(door.querySelectorAll(".cover-clue"));
const slots = Array.from(door.querySelectorAll(".door-slot"));
const clueDetails = [
  {name: "Red with the megaphone", color: "Red", file: "red-megaphone"},
  {name: "Yellow waving", color: "Yellow", file: "yellow-wave"},
  {name: "Blue with glasses", color: "Blue", file: "blue-glasses"}
];
const cluePath = index => `color-door/clues/${clueDetails[index].file}.png`;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const pendingClues = new Map();

function renderClues() {
  clueDetails.forEach((detail, index) => {
    const collected = progress.clues.includes(index);
    const slot = slots[index];
    slot.disabled = !collected;
    slot.classList.toggle("filled", collected);
    slot.setAttribute("aria-label", collected ? `View ${detail.name}` : `${detail.color} clue slot, empty`);
    hotspots[index].setAttribute("aria-label", `${collected ? "View" : "Collect"} ${detail.name}`);
    if (collected) slot.querySelector("img").src = cluePath(index);
  });
}

function openColorDoor() {
  city.hidden = true;
  door.hidden = false;
  stage.classList.add("stage-door");
  prediction.value = progress.prediction;
  renderClues();
  byId("door-back").focus();
}

function clearFlights() {
  for (const flight of pendingClues.values()) {
    flight.getAnimations().forEach(animation => animation.cancel());
    flight.remove();
  }
  pendingClues.clear();
}

function closeColorDoor() {
  door.hidden = true;
  stage.classList.remove("stage-door");
  clearFlights();
}

function showClue(index) {
  byId("door-closeup-title").textContent = clueDetails[index].name;
  byId("door-closeup-image").src = cluePath(index);
  closeup.showModal();
}

function settleClue(index) {
  progress.clues.push(index);
  saveProgress();
  renderClues();
  byId("status").textContent = `${clueDetails[index].name} added to the Clue Tray.`;
}

async function flyToTray(index) {
  const flight = new Image();
  flight.alt = "";
  flight.className = "door-flight";
  pendingClues.set(index, flight);
  flight.src = cluePath(index);
  try {
    await flight.decode();
    if (pendingClues.get(index) !== flight || door.hidden) return;

    const start = hotspots[index].getBoundingClientRect();
    const end = slots[index].querySelector("img").getBoundingClientRect();
    const bounds = stage.getBoundingClientRect();
    Object.assign(flight.style, {
      left: `${start.left - bounds.left}px`,
      top: `${start.top - bounds.top}px`,
      width: `${start.width}px`,
      height: `${start.height}px`,
      transformOrigin: "top left"
    });
    stage.append(flight);
    const x = end.left - start.left;
    const y = end.top - start.top;
    const motion = flight.animate([
      {transform: "translate(0, 0)"},
      {transform: `translate(${x * .5}px, ${y * .5 - 22}px) scale(1.05)`},
      {transform: `translate(${x}px, ${y}px) scale(${end.width / start.width}, ${end.height / start.height})`}
    ], {duration: 420, easing: "ease-in-out", fill: "forwards"});
    await motion.finished;
    if (pendingClues.get(index) === flight && !door.hidden) settleClue(index);
  } catch {
    if (pendingClues.get(index) === flight) {
      byId("status").textContent = "The clue could not load. Try again.";
    }
  } finally {
    flight.remove();
    if (pendingClues.get(index) === flight) pendingClues.delete(index);
  }
}

hotspots.forEach((hotspot, index) => {
  hotspot.addEventListener("click", () => {
    if (progress.clues.includes(index)) {
      showClue(index);
      return;
    }
    if (pendingClues.has(index)) return;
    if (reducedMotion.matches) settleClue(index);
    else flyToTray(index);
  });
  slots[index].addEventListener("click", () => showClue(index));
});

prediction.addEventListener("input", () => {
  progress.prediction = prediction.value;
  saveProgress();
});

byId("door-clear").addEventListener("click", () => {
  progress.clues = [];
  clearFlights();
  renderClues();
  saveProgress();
  byId("status").textContent = "Clue Tray cleared.";
});
byId("door-back").addEventListener("click", backToCity);
byId("door-read").addEventListener("click", () => openReader(1));
