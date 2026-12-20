const content = window.WrappedContent;
const story = new window.WrappedStoryController(content);
window.wrappedStory = story;

const page = document.querySelector(".wrapped-page");
const cover = document.querySelector("#cover-screen");
const startButton = document.querySelector("#start-button");
const mosaic = document.querySelector("#mosaic");
const storyView = document.querySelector("#story-view");
const scroller = document.querySelector("#story-scroller");
const progress = document.querySelector("#story-progress");
const count = document.querySelector("#story-count");
const cue = document.querySelector("#scroll-cue");
const announcement = document.querySelector("#story-announcement");
const musicToggle = document.querySelector("#music-toggle");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let started = false;

// Каждая лента содержит две одинаковые группы для непрерывного движения.
const rows = [
  { order: [0, 1, 2, 3, 4], widths: [1.05, 1.4, 0.78, 1.15, 0.92] },
  { order: [3, 0, 4, 1, 2], widths: [1.32, 0.82, 1.12, 1.43, 0.93] },
  { order: [1, 4, 2, 0, 3], widths: [0.85, 1.16, 1.38, 0.86, 1.19] }
];

rows.forEach((row, rowIndex) => {
  const lane = document.createElement("div");
  lane.className = `mosaic__lane mosaic__lane--${rowIndex + 1}`;
  const track = document.createElement("div");
  track.className = "mosaic__track";
  for (let repeat = 0; repeat < 2; repeat++) {
    const group = document.createElement("div");
    group.className = "mosaic__group";
    row.order.forEach((imageIndex, index) => {
      const photo = content.cover.images[imageIndex];
      if (!photo) return;
      const tile = document.createElement("div");
      tile.className = "mosaic__tile";
      tile.style.setProperty("--tile-width", row.widths[index]);
      const image = document.createElement("img");
      image.src = photo.src;
      image.alt = "";
      image.draggable = false;
      image.decoding = "async";
      image.style.objectPosition = photo.position || "center";
      tile.append(image);
      group.append(tile);
    });
    track.append(group);
  }
  lane.append(track);
  mosaic.append(lane);
});

