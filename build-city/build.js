"use strict";

const buildWindow = byId("build-city");
const buildStage = buildWindow.querySelector(".build-stage");
const buildWork = byId("build-work");
const buildGate = byId("build-gate");
const buildComparison = byId("build-comparison");
const buildInstruction = byId("build-instruction");
const buildMessage = "Build the city together.";
const buildPieces = [
  {name:"Green resident", file:"green-resident", kind:"resident", card:[377,673,192,209]},
  {name:"Purple resident", file:"purple-resident", kind:"resident", card:[589,673,192,209]},
  {name:"Yellow shop", file:"yellow-shop", kind:"building", card:[801,673,204,209]},
  {name:"Red house", file:"red-house", kind:"building", card:[1025,673,204,209]}
];
const buildSites = [
  {name:"Front foundation", kind:"building", target:[300,345,247,95], snap:[340,251,149,156]},
  {name:"Middle foundation", kind:"building", target:[680,309,177,78], snap:[704,221,126,129]},
  {name:"Far foundation", kind:"building", target:[852,290,142,70], snap:[874,229,94,96]},
  {name:"Pavement left of the fountain", kind:"resident", target:[422,477,166,126], snap:[430,478,126,119]},
  {name:"Pavement right of the fountain", kind:"resident", target:[861,471,160,130], snap:[871,470,127,124]}
];
const buildingSlots = new Map();
let buildChoice = null;
let buildPointer = null;

function buildAsset(path) {
  return `build-city/${path}`;
}

function buildPieceImage(piece) {
  const image = new Image();
  image.src = buildAsset(`pieces/${piece.file}.png`);
  image.alt = "";
  image.draggable = false;
  return image;
}

function buildFeedback(text = buildMessage) {
  buildInstruction.textContent = text;
  buildInstruction.classList.toggle("feedback",text !== buildMessage);
}

const buildTargets = buildSites.map((site,index) => {
  const target = meetBox(document.createElement("button"),...site.target);
  target.type = "button";
  target.classList.add("build-target");
  target.dataset.buildTarget = index;
  target.dataset.kind = site.kind;
  target.addEventListener("click",() => putBuildPiece(index));
  byId("build-targets").append(target);
  return target;
});

const buildControls = buildPieces.map((piece,index) => {
  const card = meetBox(document.createElement("button"),...piece.card);
  card.type = "button";
  card.classList.add("build-card");
  card.dataset.buildCard = index;
  const cardImage = buildPieceImage(piece);
  card.append(cardImage);
  byId("build-cards").append(card);

  const sprite = document.createElement("button");
  sprite.type = "button";
  sprite.classList.add("build-piece");
  const spriteImage = buildPieceImage(piece);
  sprite.append(spriteImage);
  byId("build-placed").append(sprite);

  card.addEventListener("click",event => {
    if (event.detail && card.dataset.dragged) return;
    if (buildingSlots.has(index)) returnBuildPiece(index);
    else selectBuildPiece(index,event.detail === 0);
  });
  sprite.addEventListener("click",event => {
    if (event.detail && sprite.dataset.dragged) return;
    if (buildChoice !== null && buildChoice !== index) putBuildPiece(buildingSlots.get(index));
    else selectBuildPiece(index,event.detail === 0);
  });
  bindBuildDrag(card,cardImage,index);
  bindBuildDrag(sprite,spriteImage,index);
  return {card,cardImage,sprite};
});

function selectBuildPiece(index, keyboard) {
  buildFeedback();
  buildChoice = buildChoice === index ? null : index;
  renderBuildCity();
  if (keyboard && buildChoice !== null) {
    buildTargets.find(target => target.classList.contains("available"))?.focus();
  }
}

function renderBuildCity() {
  const occupied = new Map(Array.from(buildingSlots,([piece,site]) => [site,piece]));
  buildTargets.forEach((target,index) => {
    const site = buildSites[index];
    const piece = occupied.get(index);
    const available = buildChoice !== null && buildPieces[buildChoice].kind === site.kind && piece === undefined;
    target.classList.toggle("available",available);
    target.setAttribute("aria-label",piece === undefined ? site.name : `${site.name}, occupied by ${buildPieces[piece].name}`);
    if (index < 3) buildStage.querySelectorAll(".build-cues path")[index].classList.toggle("active",available);
  });
  buildControls.forEach(({card,cardImage,sprite},index) => {
    const site = buildingSlots.get(index);
    const placed = site !== undefined;
    const name = buildPieces[index].name;
    cardImage.hidden = placed;
    card.setAttribute("aria-label",placed ? `Return ${name} to the tray` : `Select ${name}`);
    card.setAttribute("aria-pressed",!placed && buildChoice === index);
    sprite.hidden = !placed;
    sprite.setAttribute("aria-label",`Move ${name}`);
    sprite.setAttribute("aria-pressed",buildChoice === index);
    if (placed) {
      meetBox(sprite,...buildSites[site].snap);
      sprite.dataset.buildTarget = site;
    }
  });
}

function putBuildPiece(siteIndex) {
  if (buildChoice === null || siteIndex === undefined) return;
  const current = buildingSlots.get(buildChoice);
  if (current === siteIndex) return;
  const building = buildPieces[buildChoice].kind === "building";
  if (buildSites[siteIndex].kind !== buildPieces[buildChoice].kind || [...buildingSlots.values()].includes(siteIndex)) {
    buildFeedback(building ? "Choose an open foundation." : "Choose an open pavement spot.");
    return;
  }
  buildingSlots.set(buildChoice,siteIndex);
  buildChoice = null;
  buildFeedback();
  renderBuildCity();
}

function returnBuildPiece(index) {
  buildingSlots.delete(index);
  buildChoice = null;
  buildFeedback();
  renderBuildCity();
}

function clearBuildPointer() {
  buildPointer?.ghost?.remove();
  buildPointer = null;
}

function bindBuildDrag(button,image,index) {
  button.addEventListener("pointerdown",event => {
    if (!event.isPrimary || event.button !== 0) return;
    delete button.dataset.dragged;
    if (image.hidden) return;
    buildPointer = {id:event.pointerId,x:event.clientX,y:event.clientY,ghost:null};
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointermove",event => {
    if (buildPointer?.id !== event.pointerId) return;
    if (!buildPointer.ghost && Math.hypot(event.clientX-buildPointer.x,event.clientY-buildPointer.y) >= 7) {
      buildPointer.ghost = buildPieceImage(buildPieces[index]);
      buildPointer.ghost.className = "meet-drag";
      buildStage.append(buildPointer.ghost);
      button.dataset.dragged = "true";
      buildChoice = index;
      renderBuildCity();
    }
    if (buildPointer.ghost) {
      const bounds = buildStage.getBoundingClientRect();
      Object.assign(buildPointer.ghost.style,{left:`${event.clientX-bounds.left}px`,top:`${event.clientY-bounds.top}px`});
    }
  });
  button.addEventListener("pointerup",event => {
    if (buildPointer?.id !== event.pointerId) return;
    const moved = Boolean(buildPointer.ghost);
    clearBuildPointer();
    if (!moved) return;
    const hit = document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-build-target],[data-build-card]");
    if (hit?.dataset.buildTarget !== undefined) putBuildPiece(Number(hit.dataset.buildTarget));
    else if (hit?.dataset.buildCard === String(index)) returnBuildPiece(index);
    else {
      buildChoice = null;
      renderBuildCity();
    }
  });
  button.addEventListener("lostpointercapture",event => {
    if (buildPointer?.id !== event.pointerId) return;
    clearBuildPointer();
  });
}

function resetBuildCity() {
  clearBuildPointer();
  buildingSlots.clear();
  buildChoice = null;
  buildFeedback();
  renderBuildCity();
}

function openBuildCity() {
  city.hidden = true;
  buildWindow.hidden = false;
  buildStage.append(displayBar);
  byId("build-title-icon").hidden = !progress.ending;
  buildGate.hidden = progress.ending;
  buildWork.hidden = !progress.ending;
  if (progress.ending) {
    byId("build-reference").src = readerSource(23);
    renderBuildCity();
  } else {
    byId("build-neutral-logo").src = logoPath(activities[6]);
  }
  byId("build-back").focus();
}

function closeBuildCity() {
  if (buildWindow.hidden) return;
  clearBuildPointer();
  buildComparison.hidden = true;
  buildWindow.hidden = true;
  stage.prepend(displayBar);
}

function showBuildComparison() {
  const snapshot = byId("build-snapshot");
  const street = new Image();
  street.src = byId("build-street").src;
  street.alt = "The current watercolor city with the class’s placements";
  snapshot.replaceChildren(street);
  [...buildingSlots].sort((a,b) => buildSites[a[1]].snap[1]-buildSites[b[1]].snap[1]).forEach(([piece,site]) => {
    const sprite = buildPieceImage(buildPieces[piece]);
    sprite.className = "snapshot-piece";
    sprite.alt = `${buildPieces[piece].name} at ${buildSites[site].name}`;
    const [x,y,w,h] = buildSites[site].snap;
    Object.assign(sprite.style,{left:`${(x-10)*100/1153}%`,top:`${(y-94)*100/544}%`,width:`${w*100/1153}%`,height:`${h*100/544}%`});
    snapshot.append(sprite);
  });
  byId("build-story-city").src = readerSource(23);
  buildWork.hidden = true;
  buildComparison.hidden = false;
  byId("build-return").focus();
}

function backToBuilding() {
  buildComparison.hidden = true;
  buildWork.hidden = false;
  byId("build-compare").focus();
}

byId("build-back").addEventListener("click",backToCity);
byId("build-ending").addEventListener("click",() => openReader(23,6));
byId("build-reset").addEventListener("click",resetBuildCity);
byId("build-compare").addEventListener("click",showBuildComparison);
byId("build-return").addEventListener("click",backToBuilding);
document.addEventListener("keydown",event => {
  if (event.key !== "Escape" || buildWindow.hidden) return;
  if (!buildComparison.hidden) {
    event.preventDefault();
    backToBuilding();
  } else if (buildChoice !== null) {
    buildChoice = null;
    buildFeedback();
    renderBuildCity();
  }
});
renderBuildCity();
