"use strict";

const splitWindow = byId("city-split");
const splitStage = splitWindow.querySelector(".split-stage");
const mapView = byId("split-map-view");
const comparison = byId("split-comparison");
const compareButton = byId("split-compare");
const splitInstruction = byId("split-instruction");
const neighborhoods = [
  {name:"Redville", label:"REDVILLE", group:"Reds", sign:[110,288,264,72], ring:[186,445,231,147], sprite:[220,476,126,79], check:[356,539,33,33], slot:410},
  {name:"Blue Town", label:"BLUE TOWN", group:"Blues", sign:[486,205,264,72], ring:[520,330,209,121], sprite:[542,350,130,74], check:[682,401,29,29], slot:606},
  {name:"Yellow Heights", label:"YELLOW\nHEIGHTS", group:"Yellows", sign:[794,265,252,96], ring:[810,435,227,151], sprite:[831,466,137,81], check:[979,530,33,33], slot:802}
];
let selectedGroup = null;
let splitDrag = null;
const placements = new Set();

function splitAsset(path) {
  return `city-split/${path}`;
}

function splitImage(path, className = "") {
  const image = new Image();
  image.src = splitAsset(path);
  image.alt = "";
  image.draggable = false;
  image.className = className;
  return image;
}

function splitBox(tag, className, dimensions) {
  const element = document.createElement(tag);
  element.className = className;
  return meetBox(element,...dimensions);
}

const plazaControls = neighborhoods.map((area,index) => {
  const sign = splitBox("div","split-label split-sign",area.sign);
  sign.textContent = area.label;
  const ring = splitBox("div","split-ring",area.ring);
  const path = `groups/${area.group.toLowerCase()}.png`;
  const sprite = meetBox(splitImage(path,"split-sprite"),...area.sprite);
  const check = meetBox(splitImage("templates/success-check.png","split-check"),...area.check);
  const target = splitBox("button","split-target",area.ring);
  target.type = "button";
  target.dataset.plaza = index;
  byId("split-plazas").append(sign,ring,sprite,check,target);
  target.addEventListener("click", () => placeGroup(index));

  const card = splitBox("button","split-card",[area.slot,752,180,126]);
  card.type = "button";
  card.setAttribute("aria-label",area.group);
  const picture = splitImage(path);
  card.append(picture);
  byId("split-cards").append(card);

  card.addEventListener("click", event => {
    if (event.detail && card.dataset.dragged) return;
    selectedGroup = selectedGroup === index ? null : index;
    splitInstruction.textContent = selectedGroup === null ? "Place the colors." : "Choose a plaza.";
    renderCitySplit();
    if (event.detail === 0 && selectedGroup !== null) {
      plazaControls.find((_, i) => !placements.has(i))?.target.focus();
    }
  });
  card.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    delete card.dataset.dragged;
    splitDrag = {id:event.pointerId,x:event.clientX,y:event.clientY,ghost:null};
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener("pointermove", event => {
    if (splitDrag?.id !== event.pointerId) return;
    if (!splitDrag.ghost && Math.hypot(event.clientX-splitDrag.x,event.clientY-splitDrag.y) >= 7) {
      splitDrag.ghost = splitImage(path,"meet-drag");
      splitStage.append(splitDrag.ghost);
      card.dataset.dragged = "true";
      selectedGroup = index;
      renderCitySplit();
    }
    if (splitDrag.ghost) {
      const bounds = splitStage.getBoundingClientRect();
      Object.assign(splitDrag.ghost.style,{left:`${event.clientX-bounds.left}px`,top:`${event.clientY-bounds.top}px`});
    }
  });
  card.addEventListener("pointerup", event => {
    if (splitDrag?.id !== event.pointerId) return;
    const moved = Boolean(splitDrag.ghost);
    clearSplitDrag();
    if (!moved) return;
    const hit = document.elementFromPoint(event.clientX,event.clientY)?.closest(".split-target");
    if (hit) {
      placeGroup(Number(hit.dataset.plaza));
    } else {
      selectedGroup = null;
      splitInstruction.textContent = "Place the colors.";
      renderCitySplit();
    }
  });
  card.addEventListener("lostpointercapture", event => {
    if (splitDrag?.id !== event.pointerId) return;
    if (splitDrag.ghost) {
      selectedGroup = null;
      splitInstruction.textContent = "Place the colors.";
      renderCitySplit();
    }
    clearSplitDrag();
  });
  return {target,sprite,check,card,picture};
});

function clearSplitDrag() {
  splitDrag?.ghost?.remove();
  splitDrag = null;
}

function renderCitySplit() {
  plazaControls.forEach(({target,sprite,check,card,picture},index) => {
    const area = neighborhoods[index];
    const placed = placements.has(index);
    picture.hidden = placed;
    sprite.hidden = check.hidden = !placed;
    card.disabled = placed;
    card.classList.toggle("placed",placed);
    card.setAttribute("aria-pressed",selectedGroup === index);
    target.classList.toggle("ready",selectedGroup !== null);
    target.setAttribute("aria-label",`${area.name} plaza${placed ? `, ${area.group} placed` : ""}`);
  });
}

function placeGroup(index) {
  if (selectedGroup === null) return;
  if (selectedGroup === index) {
    placements.add(index);
    const target = plazaControls[index].target;
    target.classList.remove("success");
    void target.offsetWidth;
    target.classList.add("success");
    splitInstruction.textContent = placements.size === neighborhoods.length ? "All groups placed." : "Place the colors.";
    byId("status").textContent = `${neighborhoods[index].group} placed in ${neighborhoods[index].name}.`;
  } else {
    splitInstruction.textContent = "Try another neighborhood.";
  }
  selectedGroup = null;
  renderCitySplit();
}

function resetCitySplit() {
  clearSplitDrag();
  placements.clear();
  selectedGroup = null;
  splitInstruction.textContent = "Place the colors.";
  plazaControls.forEach(({target}) => target.classList.remove("success"));
  renderCitySplit();
}

function openCitySplit() {
  city.hidden = true;
  splitWindow.hidden = false;
  splitStage.append(displayBar);
  byId("split-preview-page").src = readerSource(7);
  renderCitySplit();
  byId("split-back").focus();
}

function closeCitySplit() {
  if (splitWindow.hidden) return;
  clearSplitDrag();
  comparison.hidden = true;
  mapView.hidden = false;
  stage.prepend(displayBar);
  splitWindow.hidden = true;
}

function backToSplitMap() {
  comparison.hidden = true;
  mapView.hidden = false;
  compareButton.focus();
}

byId("split-back").addEventListener("click",backToCity);
byId("split-reset").addEventListener("click",resetCitySplit);
compareButton.addEventListener("click",() => {
  byId("split-before").src = readerSource(7);
  byId("split-after").src = readerSource(11);
  mapView.hidden = true;
  comparison.hidden = false;
  byId("split-return").focus();
});
byId("split-return").addEventListener("click",backToSplitMap);
document.addEventListener("keydown",event => {
  if (event.key === "Escape" && !splitWindow.hidden && !comparison.hidden) {
    event.preventDefault();
    backToSplitMap();
  }
});
renderCitySplit();
