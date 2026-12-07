"use strict";

const paper = byId("paper");
const readerError = byId("reader-error");
const bookmarkDialog = byId("bookmark-dialog");
const feedback = byId("reader-feedback");
const previousButtons = [byId("previous"), byId("side-previous")];
const nextButtons = [byId("next"), byId("side-next")];
const decodedPages = new Map();
let storyPage = byId("story-page");
let readerPage = null;
let readerReturnLandmark = 1;
let requestedPage = 1;
let requestId = 0;
let zoom = 1;
let panX = 0;
let panY = 0;
let drag = null;
let feedbackTimer;

function readerSource(number) {
  return storyPages[number - 1];
}

function loadPage(number) {
  if (!decodedPages.has(number)) {
    const image = new Image();
    image.src = readerSource(number);
    const decoded = image.decode().then(() => image);
    decodedPages.set(number, decoded);
    decoded.catch(() => {
      if (decodedPages.get(number) === decoded) decodedPages.delete(number);
    });
  }
  return decodedPages.get(number);
}

function preloadNeighbors(number) {
  for (const entry of decodedPages.keys()) {
    if (Math.abs(entry - number) > 1) decodedPages.delete(entry);
  }
  for (const neighbor of [number - 1, number + 1]) {
    if (storyPages[neighbor - 1]) loadPage(neighbor);
  }
}

function syncReaderControls() {
  const position = readerPage ?? requestedPage;
  for (const button of previousButtons) button.disabled = position <= 1;
  for (const button of nextButtons) button.disabled = position >= storyPages.length;
  byId("bookmark").disabled = !readerPage && !progress.bookmark;
  byId("fit").disabled = !readerPage;
}

function openReader(number, returnLandmark = 1) {
  readerReturnLandmark = returnLandmark;
  city.hidden = true;
  closeColorDoor();
  closeMixReveal();
  closeBuildCity();
  closeStoryOrder();
  reader.hidden = false;
  reader.append(projectButton.parentElement);
  stage.classList.add("stage-reading");
  readerPage = null;
  byId("page-number").textContent = `— / ${storyPages.length}`;
  feedback.textContent = "";
  clearTimeout(feedbackTimer);
  showPage(number);
  reader.querySelector(".back").focus();
}

function closeReader() {
  requestId++;
  reader.hidden = true;
  readerPage = null;
  drag = null;
  storyPage.remove();
  paper.removeAttribute("aria-busy");
  stage.classList.remove("stage-reading");
}

async function showPage(number) {
  if (!storyPages[number - 1]) return;
  requestedPage = number;
  const request = ++requestId;
  const retryFocused = document.activeElement === byId("retry-page");
  if (retryFocused) paper.focus();
  readerError.hidden = true;
  paper.setAttribute("aria-busy", "true");
  syncReaderControls();
  applyZoom();
  try {
    const image = await loadPage(number);
    if (request !== requestId) return;
    image.id = "story-page";
    image.alt = `Story render ${number} of ${storyPages.length}`;
    image.draggable = false;
    if (image !== storyPage) storyPage.remove();
    storyPage = image;
    if (image.parentNode !== paper) paper.append(image);
    drag = null;
    readerPage = number;
    progress.page = number;
    if (number === 17) progress.green = true;
    if (number === 23) progress.ending = true;
    saveProgress();
    byId("page-number").textContent = `${number} / ${storyPages.length}`;
    syncReaderControls();
    fitPage();
    preloadNeighbors(number);
  } catch {
    if (request !== requestId) return;
    byId("reader-error-message").textContent = `Page ${number} could not load.`;
    readerError.hidden = false;
    if (retryFocused) byId("retry-page").focus();
  } finally {
    if (request === requestId) paper.removeAttribute("aria-busy");
  }
}

function turnPage(direction) {
  showPage((readerPage ?? requestedPage) + direction);
}

function applyZoom() {
  const ratio = storyPage.naturalWidth / storyPage.naturalHeight || 1.414;
  const imageWidth = Math.min(paper.clientWidth, paper.clientHeight * ratio);
  const imageHeight = imageWidth / ratio;
  const limitX = Math.max(0, (imageWidth * zoom - paper.clientWidth) / 2);
  const limitY = Math.max(0, (imageHeight * zoom - paper.clientHeight) / 2);
  panX = Math.max(-limitX, Math.min(limitX, panX));
  panY = Math.max(-limitY, Math.min(limitY, panY));
  paper.style.setProperty("--zoom", zoom);
  paper.style.setProperty("--pan-x", `${panX}px`);
  paper.style.setProperty("--pan-y", `${panY}px`);
  paper.classList.toggle("zoomed", zoom > 1);
  byId("zoom-out").disabled = !readerPage || zoom === 1;
  byId("zoom-in").disabled = !readerPage || zoom === 3;
}

function fitPage() {
  zoom = 1;
  panX = 0;
  panY = 0;
  applyZoom();
}

function saveBookmark() {
  if (!readerPage) return;
  progress.bookmark = readerPage;
  saveProgress();
  feedback.textContent = `Page ${readerPage} bookmarked.`;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { feedback.textContent = ""; }, 2200);
}

for (const button of previousButtons) button.addEventListener("click", () => turnPage(-1));
for (const button of nextButtons) button.addEventListener("click", () => turnPage(1));
byId("retry-page").addEventListener("click", () => showPage(requestedPage));
byId("fit").addEventListener("click", fitPage);
byId("zoom-in").addEventListener("click", () => { zoom = Math.min(3, zoom + .5); applyZoom(); });
byId("zoom-out").addEventListener("click", () => { zoom = Math.max(1, zoom - .5); applyZoom(); });
byId("bookmark").addEventListener("click", () => {
  if (!progress.bookmark) {
    saveBookmark();
    return;
  }
  byId("bookmark-title").textContent = `Bookmark · Page ${progress.bookmark}`;
  byId("bookmark-update").disabled = !readerPage;
  bookmarkDialog.showModal();
});
bookmarkDialog.querySelector("form").addEventListener("submit", event => {
  if (event.submitter?.value === "go") showPage(progress.bookmark);
  if (event.submitter?.value === "update") saveBookmark();
});
window.addEventListener("resize", applyZoom);
document.addEventListener("keydown", event => {
  if (reader.hidden || bookmarkDialog.open || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    turnPage(event.key === "ArrowLeft" ? -1 : 1);
  }
});
paper.addEventListener("pointerdown", event => {
  if (zoom === 1 || !event.isPrimary || event.button !== 0) return;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
  paper.setPointerCapture(drag.id);
});
paper.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
  panX += event.clientX - drag.x;
  panY += event.clientY - drag.y;
  drag.x = event.clientX;
  drag.y = event.clientY;
  applyZoom();
});
paper.addEventListener("lostpointercapture", () => { drag = null; });
