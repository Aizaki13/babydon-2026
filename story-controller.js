// Управляет последовательностью слайдов. Отображение слайдов подключается отдельно.
class WrappedStoryController extends EventTarget {
  constructor({ chapters = [], music = null, musicTracks = {} } = {}) {
    super();
    this.timeline = chapters.flatMap((chapter, chapterIndex) =>
      (chapter.slides || []).map((slide, slideIndex) => ({
        chapter, chapterIndex, slide, slideIndex
      }))
    );
    this.musicConfig = music;
    this.musicTracks = musicTracks;
    this.activeTrack = null;
    this.loadedSrc = null;
    this.trackPositions = new Map();
    this.musicMuted = false;
    this.audio = null;
    this.index = -1;
    this.phraseIndex = 0;
    this.state = "idle";
    this.timer = null;
    this.deadline = 0;
    this.remaining = 0;
  }

  get current() {
    return this.timeline[this.index] || null;
  }

  get phrases() {
    const slide = this.current?.slide;
    return slide?.phrases || (slide?.text ? [slide.text] : []);
  }

  get isTimed() {
    const mode = this.current?.slide.mode;
    return !mode || mode === "auto";
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  setState(state) {
    this.state = state;
    this.emit("statechange", { state });
  }

  clearTimer() {
    window.clearTimeout(this.timer);
    this.timer = null;
  }

  schedule() {
    this.clearTimer();
    this.deadline = performance.now() + this.remaining;
    this.timer = window.setTimeout(() => this.next(), this.remaining);
  }

  playMusic() {
    if (!this.audio || !this.activeTrack) return;
    const track = this.activeTrack;
    const playback = this.audio.play();
    playback?.catch((error) => {
      if (track !== this.activeTrack || error.name === "AbortError") return;
      this.emit(error.name === "NotAllowedError" ? "musicblocked" : "musicunavailable");
    });
  }

  selectMusic(slide) {
    const key = slide.sound === "original" || slide.music === false ? null : (slide.music || "main");
    if (key === this.activeTrack) return;
    if (this.audio && this.activeTrack) {
      this.trackPositions.set(this.activeTrack, this.audio.currentTime || 0);
      this.audio.pause();
    }
    this.activeTrack = null;
    const config = key === "main" ? this.musicConfig : this.musicTracks[key];
    if (!key || !config?.src) {
      this.emit("musicstate", { available: false, muted: this.musicMuted });
      return;
    }
    if (!this.audio) {
      this.audio = new Audio(config.src);
      this.audio.addEventListener("playing", () => {
        if (this.activeTrack) this.emit("musicstate", { available: true, muted: this.musicMuted });
      });
      this.audio.addEventListener("error", () => {
        if (this.activeTrack) this.emit("musicunavailable");
      });
    } else if (this.loadedSrc !== config.src) {
      this.audio.src = config.src;
    }
    this.activeTrack = key;
    this.loadedSrc = config.src;
    this.audio.loop = config.loop !== false;
    this.audio.volume = Math.max(0, Math.min(1, config.volume ?? 0.6));
    this.audio.muted = this.musicMuted;
    const position = this.trackPositions.get(key) || 0;
    try { this.audio.currentTime = position; } catch {
      const audio = this.audio;
      audio.addEventListener("loadedmetadata", () => {
        if (this.activeTrack === key) audio.currentTime = position;
      }, { once: true });
    }
    if (this.state === "playing") this.playMusic();
  }

  toggleMusic() {
    if (!this.audio) return;
    if (this.audio.paused) {
      this.playMusic();
      return;
    }
    this.musicMuted = !this.musicMuted;
    this.audio.muted = this.musicMuted;
    this.emit("musicstate", { available: true, muted: this.musicMuted });
  }

  resetMusic() {
    if (this.audio) {
      this.audio.pause();
      try { this.audio.currentTime = 0; } catch {}
    }
    this.activeTrack = null;
    this.trackPositions.clear();
    this.emit("musicstate", { available: false, muted: this.musicMuted });
  }

  show(index) {
    this.clearTimer();
    this.emit("beforechange", { from: this.index, to: index });
    this.index = index;
    this.phraseIndex = 0;
    const duration = Number(this.current.slide.durationMs);
    this.remaining = Number.isFinite(duration) && duration > 0 ? duration : 6000;
    this.selectMusic(this.current.slide);
    this.emit("slidechange", { ...this.current, index, total: this.timeline.length });
    if (this.state === "playing" && this.isTimed) this.schedule();
  }

  goTo(index) {
    if ((this.state !== "playing" && this.state !== "paused") || !Number.isInteger(index)) return false;
    if (index < 0 || index >= this.timeline.length || index === this.index) return false;
    this.show(index);
    return true;
  }

  changePhrase(direction) {
    if (this.state !== "playing" || this.current?.slide.mode !== "tap") return false;
    return this.setPhrase(this.phraseIndex + direction);
  }

  setPhrase(index) {
    if (this.state !== "playing" || !Number.isInteger(index) || index === this.phraseIndex) return false;
    if (index < 0 || index >= this.phrases.length) return false;
    this.phraseIndex = index;
    this.emit("phrasechange", { index, text: this.phrases[index], total: this.phrases.length });
    return true;
  }

  start() {
    if (!this.timeline.length) return false;
    this.clearTimer();
    this.resetMusic();
    this.setState("playing");
    this.show(0);
    return true;
  }

  next() {
    if (this.state !== "playing" && this.state !== "paused") return;
    if (this.index + 1 < this.timeline.length) {
      this.show(this.index + 1);
      return;
    }
    this.clearTimer();
    this.resetMusic();
    this.setState("complete");
    this.emit("complete");
  }

  previous() {
    if (this.state !== "playing" && this.state !== "paused") return;
    this.show(Math.max(0, this.index - 1));
  }

  pause() {
    if (this.state !== "playing") return;
    if (this.isTimed) this.remaining = Math.max(0, this.deadline - performance.now());
    this.clearTimer();
    this.audio?.pause();
    this.setState("paused");
  }

  resume() {
    if (this.state !== "paused") return;
    this.setState("playing");
    this.playMusic();
    if (this.isTimed) this.schedule();
  }

  stop() {
    this.clearTimer();
    this.resetMusic();
    this.index = -1;
    this.phraseIndex = 0;
    this.remaining = 0;
    this.setState("idle");
  }
}

window.WrappedStoryController = WrappedStoryController;
