"use strict";

const meetWindow = byId("meet-colors");
const meetStage = meetWindow.querySelector(".meet-stage");
const displayBar = stage.querySelector(".display-bar");
const meetInstruction = byId("meet-instruction");
const meetAct = byId("meet-act");
const colors = [
  {color:"Red", x:201, slot:458, clue:"music-notes", label:"Music notes", prompt:"Pretend to sing."},
  {color:"Yellow", x:659, slot:620, clue:"sun", label:"Sun", prompt:"Stretch your arms like sun rays."},
  {color:"Blue", x:1127, slot:782, clue:"sunglasses", label:"Sunglasses", prompt:"Strike a cool pose."}
];
let selectedClue = null;
let movement = null;
let pointer = null;
const matches = new Set();

function meetAsset(path) {
  return `meet-colors/${path}`;
}

function meetBox(element, x, y, width, height) {
  element.classList.add("meet-box");
  for (const [key,value] of Object.entries({x,y,w:width,h:height})) {
    element.style.setProperty(`--${key}`,value);
  }
  return element;
}

function meetImage(path, className = "") {
  const image = new Image();
  image.src = meetAsset(path);
  image.alt = "";
  image.className = className;
  image.draggable = false;
  return image;
}

const storefrontControls = colors.map(({color,x,slot,clue,label},index) => {
  const figure = meetBox(meetImage(`characters/${color.toLowerCase()}.webp`,"meet-figure"),x-39,286,356,280);
  const sign = meetBox(document.createElement("div"),x,130,278,88);
  sign.classList.add("meet-sign");
  sign.textContent = color.toUpperCase();
  const zone = meetBox(document.createElement("div"),x-33,574,344,94);
  zone.classList.add("meet-zone");
  const art = meetImage(`clues/${clue}.png`,"matched-art");
  const check = meetImage("templates/success-check.png","meet-check");
  zone.append(art,check);
  const target = meetBox(document.createElement("button"),x-39,130,356,538);
  target.type = "button";
  target.classList.add("meet-target");
  target.dataset.color = index;
  byId("meet-storefronts").append(figure,sign,zone,target);

  const card = meetBox(document.createElement("button"),slot,745,148,118);
  card.type = "button";
  card.classList.add("meet-card");
  card.setAttribute("aria-label",label);
  card.append(meetImage(`clues/${clue}.png`));
  byId("meet-clues").append(card);

  target.addEventListener("click", () => matchClue(index));
  card.addEventListener("click", event => {
    if (event.detail && card.dataset.dragged) return;
    selectedClue = selectedClue === index ? null : index;
    meetInstruction.textContent = selectedClue === null ? "Match the clues." : "Choose a color.";
    renderMeetColors();
    if (event.detail === 0 && selectedClue !== null) storefrontControls.find((_, i) => !matches.has(i))?.target.focus();
  });
  card.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    delete card.dataset.dragged;
    pointer = {id:event.pointerId, index, x:event.clientX, y:event.clientY, ghost:null};
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId) return;
    if (!pointer.ghost && Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y) >= 7) {
      pointer.ghost = meetImage(`clues/${clue}.png`,"meet-drag");
      meetStage.append(pointer.ghost);
      card.dataset.dragged = "true";
      selectedClue = index;
      renderMeetColors();
    }
    if (pointer.ghost) {
      const bounds = meetStage.getBoundingClientRect();
      Object.assign(pointer.ghost.style,{left:`${event.clientX-bounds.left}px`,top:`${event.clientY-bounds.top}px`});
    }
  });
  card.addEventListener("pointerup", event => {
    if (pointer?.id !== event.pointerId) return;
    const didDrag = Boolean(pointer.ghost);
    clearMeetPointer();
    if (!didDrag) return;
    const destination = document.elementFromPoint(event.clientX,event.clientY)?.closest(".meet-target");
    if (destination) {
      matchClue(Number(destination.dataset.color));
    } else {
      selectedClue = null;
      meetInstruction.textContent = "Match the clues.";
      renderMeetColors();
    }
  });
  card.addEventListener("lostpointercapture", event => {
    if (pointer?.id !== event.pointerId) return;
    if (pointer.ghost) {
      selectedClue = null;
      meetInstruction.textContent = "Match the clues.";
      renderMeetColors();
    }
    clearMeetPointer();
  });
  return {target,card,art,check};
});

function clearMeetPointer() {
  pointer?.ghost?.remove();
  pointer = null;
}

function renderMeetColors() {
  storefrontControls.forEach(({target,card,art,check},index) => {
    const matched = matches.has(index);
    card.disabled = matched;
    card.classList.toggle("matched",matched);
    card.setAttribute("aria-pressed",selectedClue === index);
    art.hidden = !matched;
    check.hidden = !matched;
    target.classList.toggle("ready",selectedClue !== null);
    target.classList.toggle("spotlight",movement === index);
    target.setAttribute("aria-label",`${colors[index].color} storefront${matched ? ", clue matched" : ""}`);
  });
  meetAct.disabled = matches.size !== colors.length;
  meetAct.textContent = movement === null ? "Act It Out" : movement < colors.length-1 ? "Next Action" : "Finish";
  meetInstruction.classList.toggle("movement",movement !== null);
}

function matchClue(index) {
  if (selectedClue === null) return;
  if (selectedClue === index) {
    matches.add(index);
    const target = storefrontControls[index].target;
    target.classList.remove("success");
    void target.offsetWidth;
    target.classList.add("success");
    meetInstruction.textContent = matches.size === colors.length ? "All clues matched." : "Match the clues.";
    byId("status").textContent = `${colors[index].label} matched to ${colors[index].color}.`;
  } else {
    meetInstruction.textContent = "Try another color.";
  }
  selectedClue = null;
  renderMeetColors();
}

function resetMeetColors() {
  clearMeetPointer();
  matches.clear();
  selectedClue = null;
  movement = null;
  meetInstruction.textContent = "Match the clues.";
  storefrontControls.forEach(({target}) => target.classList.remove("success"));
  renderMeetColors();
}

function openMeetColors() {
  city.hidden = true;
  meetWindow.hidden = false;
  meetStage.append(displayBar);
  renderMeetColors();
  byId("meet-back").focus();
}

function closeMeetColors() {
  if (meetWindow.hidden) return;
  clearMeetPointer();
  stage.prepend(displayBar);
  meetWindow.hidden = true;
}

byId("meet-back").addEventListener("click", backToCity);
byId("meet-reset").addEventListener("click", resetMeetColors);
meetAct.addEventListener("click", () => {
  if (movement === colors.length-1) {
    movement = null;
    meetInstruction.textContent = "All clues matched.";
  } else {
    movement = movement === null ? 0 : movement + 1;
    meetInstruction.textContent = colors[movement].prompt;
  }
  renderMeetColors();
});
renderMeetColors();
