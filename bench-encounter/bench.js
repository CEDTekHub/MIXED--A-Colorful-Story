"use strict";

const benchWindow = byId("bench-encounter");
const benchStage = benchWindow.querySelector(".bench-stage");
const benchInstruction = byId("bench-instruction");
const benchAction = byId("bench-act");
const benchSource = byId("bench-source-dialog");
const benchSourceTitle = byId("bench-source-title");
const benchSourceImage = byId("bench-source-image");
const benchToggle = byId("bench-source-toggle");
const benchPrevious = byId("bench-source-previous");
const benchDiscussion = byId("bench-discussion");
const benchLines = {
  yellow: {name:"Yellow", line:"And I feel so calm when I’m with you!"},
  blue: {name:"Blue", line:"I feel so happy when I’m near you!"}
};
let benchCharacter = null;
let benchTurn = null;
let benchSpeaker = null;
let showBenchPage = false;
let benchPageNumber = 13;

function benchBubble(character) {
  return `bench-encounter/story-reference/${character}-speech-bubble.png`;
}

function renderBench() {
  for (const character of Object.keys(benchLines)) {
    const active = (benchTurn ?? benchCharacter) === character;
    byId(`bench-${character}`).setAttribute("aria-pressed",active);
    byId(`bench-${character}-card`).setAttribute("aria-pressed",active);
  }
  benchAction.textContent = benchTurn === "blue" ? "Next Turn" : benchTurn === "yellow" ? "Done" : "Act It Out";
  benchInstruction.textContent = benchTurn ? `${benchLines[benchTurn].name}’s turn.` : "Tap Yellow or Blue.";
}

function chooseBenchCharacter(character) {
  benchCharacter = character;
  renderBench();
}

function renderBenchSource() {
  const {name,line} = benchLines[benchSpeaker];
  benchSourceTitle.textContent = showBenchPage ? benchPageNumber === 12 ? "Before They Spoke" : "The Story Page" : `${name}’s Speech Bubble`;
  benchSourceImage.alt = showBenchPage ? benchPageNumber === 12 ? "Render 12. Yellow notices Blue." : "Render 13. Blue sits on the left and Yellow on the right." : line;
  benchSourceImage.src = showBenchPage ? readerSource(benchPageNumber) : benchBubble(benchSpeaker);
  benchToggle.textContent = showBenchPage ? "Speech Bubble" : "Story Page";
  benchPrevious.hidden = !showBenchPage;
  benchPrevious.textContent = benchPageNumber === 13 ? "Before They Spoke" : "Back to the Encounter";
}

for (const character of Object.keys(benchLines)) {
  for (const button of [byId(`bench-${character}`),byId(`bench-${character}-card`)]) {
    button.addEventListener("click",() => chooseBenchCharacter(character));
  }
  byId(`bench-${character}-source`).addEventListener("click",() => {
    chooseBenchCharacter(character);
    benchSpeaker = character;
    showBenchPage = false;
    benchPageNumber = 13;
    renderBenchSource();
    benchSource.showModal();
  });
}

function openBenchEncounter() {
  city.hidden = true;
  benchWindow.hidden = false;
  benchStage.append(displayBar);
  renderBench();
  byId("bench-back").focus();
}

function closeBenchEncounter() {
  if (benchWindow.hidden) return;
  benchTurn = null;
  benchWindow.hidden = true;
  stage.prepend(displayBar);
}

benchAction.addEventListener("click",() => {
  benchTurn = benchTurn === null ? "blue" : benchTurn === "blue" ? "yellow" : null;
  renderBench();
});
benchToggle.addEventListener("click",() => {
  showBenchPage = !showBenchPage;
  renderBenchSource();
});
benchPrevious.addEventListener("click",() => {
  benchPageNumber = benchPageNumber === 13 ? 12 : 13;
  renderBenchSource();
});
byId("bench-back").addEventListener("click",backToCity);
byId("bench-discuss").addEventListener("click",() => benchDiscussion.showModal());
renderBench();
