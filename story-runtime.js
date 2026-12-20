// Один активный экран и один переход на жест. Медиа запускаются только в активной сцене.
const previousButton = document.querySelector("#previous-scene");
const sceneTimers = new Set();
let activeIndex = -1;
let transitionUntil = 0;
let direction = 0;
let activeVideo = null;
let suppressClickUntil = 0;

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function later(callback, delay) {
  const timer = window.setTimeout(() => {
    sceneTimers.delete(timer);
    callback();
  }, delay);
  sceneTimers.add(timer);
  return timer;
}

function clearSceneWork() {
  sceneTimers.forEach(timer => window.clearTimeout(timer));
  sceneTimers.clear();
  if (activeVideo) {
    activeVideo.pause();
    try { activeVideo.currentTime = 0; } catch {}
    activeVideo = null;
  }
}

function wordWall(words) {
  const wall = element("div", "scene__word-wall");
  wall.setAttribute("aria-hidden", "true");
  for (let row = 0; row < 7; row++) {
    const lane = element("div", `word-wall__lane${row % 2 ? " is-reversed" : ""}`);
    const track = element("div", "word-wall__track");
    for (let repeat = 0; repeat < 2; repeat++) {
      const group = element("div", "word-wall__group");
      for (let i = 0; i < Math.max(8, words.length); i++) {
        group.append(element("span", "word-wall__word", words[(i + row) % words.length]));
      }
      track.append(group);
    }
    lane.append(track);
    wall.append(lane);
  }
  return wall;
}

function tapZone(side, index) {
  const button = element("button", `scene__tap-zone scene__tap-zone--${side}`);
  button.type = "button";
  const badge = element("span", "scene__tap-badge");
  badge.setAttribute("aria-hidden", "true");
  badge.append(element("span", "scene__tap-arrow", side === "left" ? "←" : "→"));
  badge.append(element("span", "scene__tap-label", side === "left" ? "Назад" : "Далее"));
  button.append(badge);
  button.addEventListener("click", () => {
    if (story.index !== index) return;
    if (side === "left") previousTap();
    else forward("right");
  });
  return button;
}

function nextButton(label, index, source, className = "scene__next") {
  const button = element("button", className, label);
  button.type = "button";
  button.addEventListener("click", () => {
    if (story.index === index) forward(source);
  });
  return button;
}

function buildScene({ slide }, index) {
  const section = element("section", `story-scene story-scene--${slide.layout || "center"} scene--fit-${slide.fit || "cover"} theme-${slide.theme || "violet"}`);
  if (slide.wallStyle === "outlined") section.classList.add("story-scene--outlined-wall");
  section.inert = true;
  section.setAttribute("aria-label", `Сцена ${index + 1} из ${story.timeline.length}`);
  const art = element("div", "scene__art");
  art.setAttribute("aria-hidden", "true");
  art.append(element("span", "scene__art-number", String(index + 1).padStart(2, "0")));
  section.append(art);

  let video = null;
  let playGate = null;
  let videoToggle = null;
  let nextForError = false;
  const frames = [];
  const failedFrames = new Set();
  const missing = element("div", "scene__missing");
  missing.hidden = true;

  if (slide.type === "image") {
    const ambient = element("img", "scene__ambient");
    ambient.alt = "";
    ambient.setAttribute("aria-hidden", "true");
    const photo = element("img", "scene__media");
    photo.alt = "";
    photo.decoding = "async";
    photo.style.objectPosition = slide.position || "center";
    photo.addEventListener("load", () => {
      section.classList.add("has-media");
      ambient.src = slide.src;
    });
    photo.addEventListener("error", () => {
      missing.textContent = `Фото недоступно · ${slide.src.split("/").pop()}`;
      missing.hidden = false;
    });
    photo.src = slide.src;
    section.append(ambient, photo);
  } else if (slide.type === "slideshow") {
    slide.frames.forEach((src, frameIndex) => {
      const frame = element("img", `scene__frame${frameIndex === 0 ? " is-visible" : ""}`);
      frame.alt = "";
      frame.style.objectPosition = slide.position || "center";
      frame.addEventListener("error", () => {
        failedFrames.add(frameIndex);
        if (frame.classList.contains("is-visible")) {
          missing.textContent = `Фото недоступно · ${src.split("/").pop()}`;
          missing.hidden = false;
        }
      });
      frame.src = src;
      frames.push(frame);
      section.append(frame);
    });
  } else if (slide.type === "video") {
    video = element("video", "scene__media scene__video");
    video.playsInline = true;
    video.muted = slide.sound !== "original";
    video.loop = !!slide.loop;
    video.preload = "none";
    video.style.objectPosition = slide.position || "center";
    if (slide.poster) video.poster = slide.poster;
    video.addEventListener("loadeddata", () => section.classList.add("has-media"));
    video.addEventListener("ended", () => {
      if (started && story.index === index && !slide.loop) forward("ended");
    });
    playGate = element("button", "scene__play-gate", "Воспроизвести видео");
    playGate.type = "button";
    playGate.hidden = true;
    playGate.addEventListener("click", () => playVideo(video, playGate, index));
    videoToggle = element("button", "scene__video-toggle", "Ⅱ");
    videoToggle.type = "button";
    videoToggle.setAttribute("aria-label", "Пауза видео");
    videoToggle.addEventListener("click", () => {
      if (story.index !== index) return;
      if (video.paused) playVideo(video, playGate, index);
      else video.pause();
    });
    video.addEventListener("playing", () => {
      playGate.hidden = true;
      videoToggle.textContent = "Ⅱ";
      videoToggle.setAttribute("aria-label", "Пауза видео");
    });
    video.addEventListener("pause", () => {
      videoToggle.textContent = "▶";
      videoToggle.setAttribute("aria-label", "Воспроизвести видео");
    });
    video.addEventListener("error", () => {
      missing.textContent = "Видео недоступно";
      missing.hidden = false;
      playGate.hidden = true;
      videoToggle.hidden = true;
    });
    section.append(video);
  }

  if (slide.type === "words") section.append(wordWall(slide.words || slide.credits || []));
  if (slide.credits?.length) {
    section.append(wordWall(slide.credits));
    const credits = element("div", "scene__credits");
    credits.setAttribute("aria-hidden", "true");
    const roll = element("div", "credits__roll");
    for (let repeat = 0; repeat < 2; repeat++) {
      const group = element("div", "credits__group");
      slide.credits.forEach(name => group.append(element("span", "credits__name", name)));
      roll.append(group);
    }
    credits.append(roll);
    const accessible = element("ol", "sr-only");
    slide.credits.forEach(name => accessible.append(element("li", "", name)));
    section.append(credits, accessible);
  }

  const shade = element("div", "scene__shade");
  shade.setAttribute("aria-hidden", "true");
  section.append(shade);
  const copy = element("div", "scene__copy");
  const phrases = slide.phrases || (slide.text ? [slide.text] : []);
  let title = null;
  if (phrases.length) {
    title = element("h2", "scene__title");
    if (phrases.length > 1 || slide.mode === "tap") {
      section.classList.add("has-phrases");
      phrases.forEach((phrase, phraseIndex) => {
        const line = element("span", `scene__phrase${phraseIndex === 0 ? " is-visible" : ""}`, phrase);
        line.setAttribute("aria-hidden", "true");
        title.append(line);
      });
      title.setAttribute("aria-label", phrases[0]);
    } else title.textContent = phrases[0];
    copy.append(title);
  }
  let listSlot = null;
  if (slide.list) {
    listSlot = element("div", "scene__list-slot");
    const list = element("ul", "scene__list");
    slide.list.forEach(item => list.append(element("li", "", item)));
    if (!slide.list.length) list.setAttribute("aria-hidden", "true");
    listSlot.append(list);
    copy.append(listSlot);
  }
  section.append(copy, missing);
  if (slide.mode === "tap") section.append(tapZone("left", index), tapZone("right", index));
  if (slide.mode === "action") section.append(nextButton(slide.actionLabel, index, "action", "scene__action"));
  if (slide.canSkip || slide.type === "video") {
    const next = nextButton("Далее →", index, "skip");
    next.hidden = !slide.canSkip;
    section.append(next);
    // При ошибке видео переход остаётся доступен вручную.
    if (video) video.addEventListener("error", () => {
      nextForError = true;
      if (index < story.timeline.length - 1) {
        next.hidden = false;
        next.dataset.mediaError = "true";
      }
    });
  }
  if (playGate) section.append(playGate, videoToggle);
  scroller.append(section);
  return { section, video, playGate, videoToggle, frames, failedFrames, title, listSlot, missing,
    get nextForError() { return nextForError; } };
}

const sceneViews = story.timeline.map(buildScene);
const tracks = story.timeline.map(() => {
  const track = element("span", "story-progress__track");
  track.append(element("span", "story-progress__fill"));
  progress.append(track);
  return track;
});

function playVideo(video, gate, index) {
  if (!started || story.index !== index) return;
  const playback = video.play();
  playback?.catch(error => {
    if (!started || story.index !== index || error.name === "AbortError") return;
    if (error.name === "NotAllowedError") gate.hidden = false;
  });
}

function moveScene(step) {
  if (!started || performance.now() < transitionUntil) return false;
  const target = story.index + step;
  if (target < 0 || target >= story.timeline.length) return false;
  direction = step;
  const moved = story.goTo(target);
  direction = 0;
  return moved;
}

function forward(source) {
  if (!started) return false;
  const slide = story.current?.slide;
  if (!slide) return false;
  const index = story.index;
  const automatic = source === "ended" || source === "timer";
  const wait = transitionUntil - performance.now();
  if (wait > 0) {
    if (automatic) later(() => { if (story.index === index) forward(source); }, wait + 10);
    return false;
  }
  if (source === "right" && slide.mode === "tap") {
    if (story.changePhrase(1)) { transitionUntil = performance.now() + 350; return true; }
    return moveScene(1);
  }
  const ready = slide.type !== "slideshow" || story.phraseIndex >= story.phrases.length - 1;
  const allowed = (slide.mode === "scroll" && source === "scroll" && ready) ||
    (slide.mode === "action" && source === "action") ||
    (slide.mode === "video" && source === "ended" && !slide.loop) ||
    (slide.mode === "timed" && source === "timer") ||
    (slide.canSkip && source === "skip") ||
    (source === "skip" && sceneViews[index].nextForError);
  return allowed ? moveScene(1) : false;
}

function previousTap() {
  if (!started || performance.now() < transitionUntil) return false;
  if (story.changePhrase(-1)) { transitionUntil = performance.now() + 350; return true; }
  return moveScene(-1);
}

function renderChrome() {
  const index = story.index;
  const slide = story.current?.slide;
  if (!slide) return;
  const phrases = story.phrases;
  tracks.forEach((track, i) => {
    const fill = i < index ? 1 : i > index ? 0 :
      phrases.length > 1 ? (story.phraseIndex + 1) / phrases.length : 1;
    track.style.setProperty("--progress", fill);
  });
  count.textContent = `${String(index + 1).padStart(2, "0")} / ${String(sceneViews.length).padStart(2, "0")}`;
  const ready = slide.type !== "slideshow" || story.phraseIndex >= phrases.length - 1;
  cue.hidden = slide.mode !== "scroll" || !ready || index === sceneViews.length - 1;
  cue.classList.toggle("is-clean", !!slide.clean);
  previousButton.hidden = index <= 0 || slide.mode === "tap";
  const view = sceneViews[index];
  if (view.title && phrases.length > 1) {
    view.title.setAttribute("aria-label", phrases[story.phraseIndex]);
    view.title.querySelectorAll(".scene__phrase").forEach((line, i) => line.classList.toggle("is-visible", i === story.phraseIndex));
  }
  if (view.listSlot) view.listSlot.classList.toggle("is-visible", story.phraseIndex > 0);
  if (slide.mode === "tap") {
    const left = view.section.querySelector(".scene__tap-zone--left");
    const right = view.section.querySelector(".scene__tap-zone--right");
    left.setAttribute("aria-label", story.phraseIndex ? "Предыдущая фраза" : "Предыдущая сцена");
    right.setAttribute("aria-label", story.phraseIndex < phrases.length - 1 ? "Следующая фраза" : "Следующая сцена");
    right.disabled = index === sceneViews.length - 1 && story.phraseIndex >= phrases.length - 1;
  }
  announcement.textContent = phrases[story.phraseIndex] || "";
}

function enterScene() {
  const index = story.index;
  const slide = story.current.slide;
  const old = sceneViews[activeIndex]?.section;
  if (old) {
    old.classList.remove("is-active");
    old.classList.add("is-leaving");
    old.inert = true;
    window.setTimeout(() => { if (!old.classList.contains("is-active")) old.classList.remove("is-leaving"); }, 700);
  }
  activeIndex = index;
  if (direction < 0 && slide.mode === "tap") story.phraseIndex = Math.max(0, story.phrases.length - 1);
  const view = sceneViews[index];
  view.section.classList.remove("is-leaving");
  view.section.classList.add("is-active");
  view.section.inert = false;
  transitionUntil = performance.now() + 650;
  renderChrome();

  if (view.video) {
    activeVideo = view.video;
    if (!view.video.getAttribute("src")) view.video.src = slide.src;
    playVideo(view.video, view.playGate, index);
  }
  if (slide.type === "slideshow") {
    let frameIndex = 0;
    view.frames.forEach((frame, i) => frame.classList.toggle("is-visible", i === 0));
    const showFrameStatus = () => {
      view.missing.hidden = !view.failedFrames.has(frameIndex);
      if (!view.missing.hidden) view.missing.textContent = `Фото недоступно · ${slide.frames[frameIndex].split("/").pop()}`;
    };
    showFrameStatus();
    const nextFrame = () => {
      frameIndex = (frameIndex + 1) % view.frames.length;
      view.frames.forEach((frame, i) => frame.classList.toggle("is-visible", i === frameIndex));
      showFrameStatus();
      later(nextFrame, slide.frameMs || 2200);
    };
    if (view.frames.length > 1) later(nextFrame, slide.frameMs || 2200);
    if (story.phrases.length > 1) later(() => story.setPhrase(1), slide.phraseDelayMs || 4800);
  }
  if (slide.mode === "timed") later(() => forward("timer"), slide.durationMs || 4000);
}

story.addEventListener("beforechange", clearSceneWork);
story.addEventListener("slidechange", enterScene);
story.addEventListener("phrasechange", renderChrome);
story.addEventListener("musicstate", event => {
  musicToggle.hidden = !started || !event.detail.available;
  musicToggle.setAttribute("aria-pressed", String(!!event.detail.muted));
  musicToggle.setAttribute("aria-label", event.detail.muted ? "Включить музыку" : "Выключить музыку");
});
story.addEventListener("musicunavailable", () => { musicToggle.hidden = true; });
story.addEventListener("musicblocked", () => {
  if (!started) return;
  musicToggle.hidden = false;
  musicToggle.setAttribute("aria-label", "Включить музыку");
});
musicToggle.addEventListener("click", () => story.toggleMusic());
previousButton.addEventListener("click", () => moveScene(-1));
cue.addEventListener("click", () => forward("scroll"));

startButton.addEventListener("click", () => {
  if (started || !sceneViews.length) return;
  started = true;
  storyView.inert = false;
  storyView.removeAttribute("aria-hidden");
  cover.inert = true;
  page.classList.add("is-started");
  story.start();
  scroller.focus({ preventScroll: true });
  window.dispatchEvent(new CustomEvent("wrapped:started", { detail: { controller: story } }));
});

document.querySelector("#back-to-cover").addEventListener("click", () => {
  started = false;
  clearSceneWork();
  sceneViews.forEach(view => {
    view.section.classList.remove("is-active", "is-leaving");
    view.section.inert = true;
  });
  activeIndex = -1;
  transitionUntil = 0;
  story.stop();
  cover.inert = false;
  page.classList.remove("is-started");
  startButton.focus({ preventScroll: true });
  storyView.inert = true;
  storyView.setAttribute("aria-hidden", "true");
  musicToggle.hidden = true;
});

// Колесо и свайп считаются одним жестом до отпускания или короткой паузы.
let wheelIdle = 0;
let wheelDistance = 0;
let wheelConsumed = false;
scroller.addEventListener("wheel", event => {
  if (!started || event.ctrlKey) return;
  event.preventDefault();
  window.clearTimeout(wheelIdle);
  wheelIdle = window.setTimeout(() => { wheelDistance = 0; wheelConsumed = false; }, 240);
  if (wheelConsumed) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 800 : 1;
  wheelDistance += event.deltaY * unit;
  if (Math.abs(wheelDistance) < 60) return;
  wheelConsumed = true;
  if (wheelDistance > 0) forward("scroll");
  else moveScene(-1);
}, { passive: false });

let pointerStart = null;
scroller.addEventListener("pointerdown", event => {
  if (event.isPrimary === false) { pointerStart = null; return; }
  if (event.pointerType === "touch" || event.pointerType === "pen") {
    pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
});
scroller.addEventListener("pointercancel", () => { pointerStart = null; });
scroller.addEventListener("pointerup", event => {
  if (!pointerStart || event.pointerId !== pointerStart.id) return;
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  pointerStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 48) return;
  suppressClickUntil = performance.now() + 450;
  if (Math.abs(dy) > Math.abs(dx)) {
    if (dy < 0) forward("scroll");
    else moveScene(-1);
  } else if (story.current?.slide.mode === "tap") {
    if (dx < 0) forward("right");
    else previousTap();
  }
});
scroller.addEventListener("click", event => {
  if (performance.now() < suppressClickUntil) { event.preventDefault(); event.stopPropagation(); }
}, true);

document.addEventListener("keydown", event => {
  if (!started || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowDown") { event.preventDefault(); forward("scroll"); }
  else if (event.key === "ArrowUp") { event.preventDefault(); moveScene(-1); }
  else if (event.key === "ArrowRight") { event.preventDefault(); forward("right"); }
  else if (event.key === "ArrowLeft") { event.preventDefault(); previousTap(); }
});
