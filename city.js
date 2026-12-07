"use strict";

const activities = [
  {title: "The Color Door", logo: "the-color-door"},
  {title: "Read the Story", logo: "read-the-story"},
  {title: "Meet the Colors", logo: "meet-the-colors"},
  {title: "The City Split", logo: "the-city-split"},
  {title: "The Bench Encounter", logo: "the-bench-encounter"},
  {title: "Mix & Reveal", logo: "mix-and-reveal"},
  {title: "Build Our Color City", logo: "build-our-color-city"},
  {title: "Put the Story in Order", logo: "put-the-story-in-order"}
];

const byId = id => document.getElementById(id);
const stage = byId("stage");
const city = byId("city");
const reader = byId("reader");
const pending = byId("pending");
const resetDialog = byId("reset-dialog");
const projectButton = byId("project");
const fullButton = byId("fullscreen");
const openButton = byId("open");
const storageKey = "eduspark-mixed-story-v1";
const initialProgress = () => ({selected: 0, page: 1, bookmark: null, green: false, ending: false, clues: [], prediction: ""});

function readProgress() {
  const defaults = initialProgress();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return defaults;
    if (Number.isInteger(saved.selected) && activities[saved.selected]) defaults.selected = saved.selected;
    if (Number.isInteger(saved.page) && storyPages[saved.page - 1]) defaults.page = saved.page;
    if (Number.isInteger(saved.bookmark) && storyPages[saved.bookmark - 1]) defaults.bookmark = saved.bookmark;
    defaults.green = saved.green === true;
    defaults.ending = saved.ending === true;
    if (Array.isArray(saved.clues)) defaults.clues = [0, 1, 2].filter(index => saved.clues.includes(index));
    if (typeof saved.prediction === "string") defaults.prediction = saved.prediction.slice(0, 160);
  } catch {
    // The hub also runs in browsers that restrict storage for local files.
  }
  return defaults;
}

let progress = readProgress();
let projectMode = false;
let expandedFullscreen = false;

function saveProgress() {
  try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch {}
}

const logoPath = activity => `logos/${activity.logo}.png`;
function landingAsset(path) {
  return path;
}

const landingPreviews = ["interface/door-inlay.png", storyPages[0],
  "assets/landing/meet.webp", "assets/landing/split.webp", "assets/landing/bench.webp",
  "assets/landing/mix.webp", "assets/landing/build.webp", "assets/landing/order.webp"];
let previewRequest = 0;
let currentPreviewSource;

function previewActivity(index) {
  const activity = activities[index];
  const image = byId("preview");
  const neutral = logoPath(activity);
  const source = index >= 6 && !progress.ending ? neutral : landingAsset(landingPreviews[index]);
  byId("small-logo").src = neutral;
  byId("activity-title").textContent = activity.title;
  openButton.title = activity.title;
  image.alt = `${activity.title} preview`;
  if (source === currentPreviewSource) return;
  currentPreviewSource = source;
  const request = ++previewRequest;
  image.src = neutral;
  if (source === neutral) return;
  const candidate = new Image();
  candidate.onload = () => {
    if (request === previewRequest) image.src = source;
  };
  candidate.onerror = () => {
    if (request === previewRequest) currentPreviewSource = null;
  };
  candidate.src = source;
}

function selectLandmark(index, persist = false) {
  progress.selected = index;
  if (persist) saveProgress();
  renderCity();
}

const storefronts = activities.map((activity, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "landmark";
  if (activity.logo === "build-our-color-city") button.classList.add("city-builder-landmark");
  button.setAttribute("aria-label", activity.title);
  button.style.setProperty("--x", [43.6, 59.4, 74.6, 89.6][index % 4] + "%");
  button.style.setProperty("--y", (index < 4 ? 13.2 : 50.5) + "%");
  const logo = new Image();
  logo.src = logoPath(activity);
  logo.alt = "";
  button.append(logo);
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" || event.pointerType === "pen") selectLandmark(index);
  });
  button.addEventListener("focus", () => selectLandmark(index));
  button.addEventListener("click", () => {
    selectLandmark(index, true);
    byId("status").textContent = `${activity.title} selected. Use Open Window to launch it.`;
  });
  byId("landmarks").append(button);
  return button;
});

function renderCity() {
  if (!city.hidden && !city.contains(projectButton)) city.append(projectButton.parentElement);
  storefronts.forEach((button, index) => button.setAttribute("aria-pressed", index === progress.selected));
  previewActivity(progress.selected);
}

function openSelection() {
  saveProgress();
  stage.prepend(projectButton.parentElement);
  const activity = activities[progress.selected];
  if (progress.selected === 0) {
    openColorDoor();
    return;
  }
  if (progress.selected === 1) {
    openReader(progress.page);
    return;
  }
  if (progress.selected === 2) {
    openMeetColors();
    return;
  }
  if (progress.selected === 3) {
    openCitySplit();
    return;
  }
  if (progress.selected === 4) {
    openBenchEncounter();
    return;
  }
  if (progress.selected === 5) {
    openMixReveal();
    return;
  }
  if (progress.selected === 6) {
    openBuildCity();
    return;
  }
  if (progress.selected === 7) {
    openStoryOrder();
    return;
  }
  byId("pending-logo").src = logoPath(activity);
  byId("pending-title").textContent = activity.title;
  pending.showModal();
}
openButton.addEventListener("click", openSelection);

function backToCity() {
  if (!reader.hidden) {
    closeReader();
    progress.selected = readerReturnLandmark;
    saveProgress();
  }
  closeColorDoor();
  closeMeetColors();
  closeCitySplit();
  closeBenchEncounter();
  closeMixReveal();
  closeBuildCity();
  closeStoryOrder();
  city.hidden = false;
  stage.classList.remove("stage-reading");
  renderCity();
  storefronts[progress.selected].focus();
}
reader.querySelector(".back").addEventListener("click", backToCity);

byId("reset").addEventListener("click", () => {
  resetDialog.showModal();
});
resetDialog.querySelector("form").addEventListener("submit", event => {
  if (event.submitter?.value === "reset") {
    progress = {...initialProgress(), selected: progress.selected};
    saveProgress();
    renderCity();
    renderClues();
    resetMeetColors();
    resetCitySplit();
    resetMixReveal();
    resetMixExpansion();
    resetBuildCity();
    resetStoryOrder();
    byId("door-prediction").value = "";
    byId("status").textContent = "Story progress, clues, and prediction reset.";
  }
});

function renderDisplay() {
  const full = document.fullscreenElement === stage || expandedFullscreen;
  stage.classList.toggle("project", projectMode || expandedFullscreen);
  projectButton.setAttribute("aria-pressed", projectMode);
  projectButton.querySelector("span").textContent = projectMode ? "Exit Project Mode" : "Project Mode";
  fullButton.setAttribute("aria-pressed", full);
  fullButton.querySelector("span").textContent = full ? "Exit Full Screen" : "Full Screen";
}

projectButton.addEventListener("click", () => {
  projectMode = !projectMode;
  renderDisplay();
});
fullButton.addEventListener("click", async () => {
  if (document.fullscreenElement === stage) {
    await document.exitFullscreen();
  } else if (expandedFullscreen) {
    expandedFullscreen = false;
  } else {
    try {
      if (!stage.requestFullscreen) throw new Error("Fullscreen unavailable");
      await stage.requestFullscreen();
    } catch {
      expandedFullscreen = true;
    }
  }
  renderDisplay();
});
document.addEventListener("fullscreenchange", renderDisplay);
document.addEventListener("keydown", event => {
  if (document.querySelector("dialog[open]")) return;
  if (event.key === "Escape" && expandedFullscreen) {
    expandedFullscreen = false;
    renderDisplay();
  }

});

renderCity();
renderDisplay();
