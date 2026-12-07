"use strict";

const mixWindow = byId("mix-reveal");
const mixStage = mixWindow.querySelector(".mix-stage");
const mixInstruction = byId("mix-instruction");
const mixPrediction = byId("mix-prediction");
const mixTurn = byId("mix-turn");
const mixPot = byId("mix-pot");
const mixedDrops = new Set();
let selectedDrop = null;
let dropPointer = null;
let potHighlight = null;

const dropCards = ["Yellow","Blue"].map(name => {
  const card = byId(`mix-${name.toLowerCase()}`);
  return {name,card,image:card.querySelector("img")};
});

function renderMix() {
  dropCards.forEach(({name,card,image},index) => {
    const added = mixedDrops.has(index);
    card.disabled = added;
    card.setAttribute("aria-pressed",selectedDrop === index);
    card.setAttribute("aria-label",added ? `${name} drop added` : `Select ${name} drop`);
    image.hidden = added;
  });
  const ready = mixedDrops.size === dropCards.length;
  mixTurn.disabled = !ready;
  mixInstruction.textContent = ready ? "Share your prediction." : "Move Yellow and Blue to the pot.";
  mixPot.classList.toggle("ready",selectedDrop !== null);
}

function clearDropPointer() {
  dropPointer?.ghost?.remove();
  dropPointer = null;
}

function clearMixMotion() {
  clearDropPointer();
  mixStage.querySelectorAll(".mix-flight").forEach(sprite => {
    sprite.getAnimations().forEach(animation => animation.cancel());
    sprite.remove();
  });
  potHighlight?.cancel();
}

function createMixSprite(image, x, y, width, height) {
  const sprite = image.cloneNode();
  sprite.hidden = false;
  sprite.className = "mix-flight";
  const bounds = mixStage.getBoundingClientRect();
  Object.assign(sprite.style,{
    left:`${x-bounds.left}px`, top:`${y-bounds.top}px`,
    width:`${width}px`, height:`${height}px`
  });
  mixStage.append(sprite);
  return sprite;
}

function animateDrop(image, origin) {
  if (reducedMotion.matches) return;
  const pot = mixPot.getBoundingClientRect();
  const sprite = createMixSprite(image,origin.left,origin.top,origin.width,origin.height);
  const x = pot.left + pot.width * .5 - (origin.left + origin.width * .5);
  const y = pot.top + pot.height * .22 - (origin.top + origin.height * .5);
  const flight = sprite.animate([
    {transform:"translate(0, 0)",opacity:1},
    {transform:`translate(${x*.63}px,${y*.63-16}px) scale(.8)`,opacity:.93},
    {transform:`translate(${x}px,${y}px) scale(.28)`,opacity:0}
  ],{duration:345,easing:"ease-out"});
  flight.finished.then(() => sprite.remove(),() => sprite.remove());
  potHighlight?.cancel();
  potHighlight = mixPot.querySelector("img").animate([
    {filter:"drop-shadow(0 0 0 transparent)",offset:.48},
    {filter:"drop-shadow(0 0 .55cqw #ffdd87)",offset:.72},
    {filter:"drop-shadow(0 0 0 transparent)",offset:1}
  ],{duration:590});
}

function addDrop(origin) {
  if (selectedDrop === null || mixedDrops.has(selectedDrop)) return;
  const index = selectedDrop;
  const {name,image} = dropCards[index];
  animateDrop(image,origin ?? image.getBoundingClientRect());
  mixedDrops.add(index);
  selectedDrop = null;
  renderMix();
  byId("status").textContent = `${name} added to the closed pot.`;
}

dropCards.forEach(({card,image},index) => {
  card.addEventListener("click",event => {
    if (event.detail && card.dataset.dragged) return;
    selectedDrop = selectedDrop === index ? null : index;
    renderMix();
    if (event.detail === 0 && selectedDrop !== null) mixPot.focus();
  });
  card.addEventListener("pointerdown",event => {
    if (!event.isPrimary || event.button !== 0) return;
    delete card.dataset.dragged;
    dropPointer = {id:event.pointerId,x:event.clientX,y:event.clientY,ghost:null};
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener("pointermove",event => {
    if (dropPointer?.id !== event.pointerId) return;
    if (!dropPointer.ghost && Math.hypot(event.clientX-dropPointer.x,event.clientY-dropPointer.y) >= 7) {
      const box = image.getBoundingClientRect();
      dropPointer.ghost = createMixSprite(image,box.left,box.top,box.width,box.height);
      dropPointer.ghost.style.transform = "translate(-50%, -50%)";
      card.dataset.dragged = "true";
      selectedDrop = index;
      renderMix();
    }
    if (dropPointer.ghost) {
      const bounds = mixStage.getBoundingClientRect();
      Object.assign(dropPointer.ghost.style,{left:`${event.clientX-bounds.left}px`,top:`${event.clientY-bounds.top}px`});
    }
  });
  card.addEventListener("pointerup",event => {
    if (dropPointer?.id !== event.pointerId) return;
    const origin = dropPointer.ghost?.getBoundingClientRect();
    clearDropPointer();
    if (!origin) return;
    if (document.elementFromPoint(event.clientX,event.clientY)?.closest("#mix-pot")) {
      addDrop(origin);
    } else {
      selectedDrop = null;
      renderMix();
    }
  });
  card.addEventListener("lostpointercapture",event => {
    if (dropPointer?.id !== event.pointerId) return;
    if (dropPointer.ghost) {
      selectedDrop = null;
      renderMix();
    }
    clearDropPointer();
  });
});

function openMixReveal() {
  city.hidden = true;
  mixWindow.hidden = false;
  setMixTab(0);
  mixStage.append(displayBar);
  renderMix();
  fitMixPrediction();
  byId("mix-back").focus();
}

function closeMixReveal() {
  if (mixWindow.hidden) return;
  clearMixMotion();
  mixWindow.hidden = true;
  stage.prepend(displayBar);
}

function fitMixPrediction() {
  mixPrediction.style.fontSize = "";
  if (!mixPrediction.clientHeight || !mixPrediction.value) return;
  for (let size = 2.35; size >= 1.25 && mixPrediction.scrollHeight > mixPrediction.clientHeight; size -= .1) {
    mixPrediction.style.fontSize = `${size}cqw`;
  }
}

function resetMixReveal() {
  clearMixMotion();
  selectedDrop = null;
  mixedDrops.clear();
  mixPrediction.value = "";
  fitMixPrediction();
  renderMix();
}

mixPrediction.addEventListener("input",() => {
  if (mixPrediction.value.includes("\n")) {
    const caret = mixPrediction.selectionStart;
    mixPrediction.value = mixPrediction.value.replaceAll("\n"," ");
    mixPrediction.setSelectionRange(caret,caret);
  }
  fitMixPrediction();
});
window.addEventListener("resize",fitMixPrediction);
byId("mix-back").addEventListener("click",backToCity);
byId("mix-reset").addEventListener("click",resetMixReveal);
mixPot.addEventListener("click",() => addDrop());
function turnMixPage() {
  if (!mixWindow.hidden && mixedDrops.size === dropCards.length) openReader(17,5);
}
mixTurn.addEventListener("click",turnMixPage);
mixTurn.addEventListener("pointerup",event => {
  if (event.pointerType === "touch" && event.isPrimary
      && document.elementFromPoint(event.clientX,event.clientY)?.closest("#mix-turn")) {
    turnMixPage();
  }
});
renderMix();
