// Продолжение истории. Порядок объектов определяет порядок сцен.
const imageScene = (number, options = {}) => ({
  id: `photo-${number}`, type: "image", mode: "scroll", layout: "center",
  src: `assets/images/${number}.jpg`, theme: "violet", ...options
});

const videoFiles = {
  11: "11.MP4", 12: "12.mp4", 18: "18.mp4", 20: "20.MOV",
  25: "25.MP4", 26: "26.MP4", 28: "28.MP4", 29: "29.mp4", 30: "30.mp4"
};
const videoScene = (number, options = {}) => ({
  id: `video-${number}`, type: "video", mode: "video", layout: "center",
  src: `assets/videos/${videoFiles[number]}`, music: "mm", sound: "muted", ...options
});

window.WrappedContent.musicTracks = {
  mm: { src: "assets/music/mm.mp3", volume: 0.6, loop: true }
};

window.WrappedContent.chapters.push({
  id: "sanya-and-events", title: "События 2026",
  slides: [
    imageScene(5, { id: "sanya-photo", clean: true }),
    {
      id: "sanya-montage", type: "slideshow", mode: "scroll", layout: "center", theme: "pink",
      frames: ["s", "ss", "sss", "ssss", "sssss"].map(name => `assets/images/${name}.jpg`),
      frameMs: 2200, phraseDelayMs: 4800,
      phrases: [
        "Саша Куприков переехал семьёй в Чехию, и тут началась взрослая жизнь",
        "И список воздуханства"
      ],
      list: []
    },
    imageScene(55, { clean: true }),
    imageScene(6, { clean: true }),
    imageScene(7, { mode: "tap", text: "До", layout: "center" }),
    imageScene(8, { text: "А после спились", layout: "bottom" }),
    imageScene(9, { text: "Первая встреча в Чехах", layout: "bottom", theme: "pink" }),
    imageScene(10, { clean: true }),
    videoScene(11, { music: false, sound: "original", text: "Айзаки Игорь Купчак", canSkip: true }),
    videoScene(12, { music: false, sound: "original" }),
    imageScene(13, { mode: "tap", music: "mm", text: "В Пардубах встретили Пана Дмитрия, который угостил купюрой 2000 Kč", layout: "bottom", theme: "pink" }),
    imageScene(14, { mode: "tap", music: "mm", clean: true }),
    imageScene(15, { mode: "action", music: "mm", clean: true, actionLabel: "???" }),
    imageScene(16, { music: "mm", clean: true }),
    imageScene(17, { mode: "tap", music: "mm", clean: true }),
    videoScene(18, { text: "Пахан дал фофан" }),
    imageScene(19, { mode: "timed", music: "mm", durationMs: 8500, canSkip: true, layout: "bottom", text: "Мега форс мема даже за пределами группы его фотографии распечатаны и то страх" }),
    {
      id: "lavochka", type: "words", mode: "tap", music: "mm", layout: "center", theme: "pink", wallStyle: "outlined",
      words: ["ЛИЛЬКА"], text: "КТО МАСЛАЛ НА ЛАВОЧКЕ"
    },
    videoScene(20),
    imageScene(21, { mode: "tap", music: "mm", text: "У пацыков съехатся это уже не желание, а нужда", layout: "bottom" }),
    imageScene(22, { mode: "tap", music: "mm", text: "Максим могнул", layout: "bottom", theme: "lime" }),
    imageScene(23, { mode: "tap", music: "mm", clean: true }),
    imageScene(24, { music: "mm", clean: true }),
    videoScene(25, { text: "Вошанець воюет и всё" }),
    videoScene(26, { text: "Павелка пропав на пол года" }),
    imageScene(27, { music: "mm", clean: true }),
    videoScene(28),
    videoScene(29, { music: false, sound: "original" }),
    { id: "final-intro", type: "words", mode: "timed", music: false, layout: "center", durationMs: 3500, text: "Ну и напоследок", theme: "lime" },
    videoScene(30, {
      music: false, sound: "original", loop: true, layout: "credits", credits: [
        "Akiza_13", "yanerusik", "Kupdup", "sakurasenko", "heizzou0", "suss_nnnt", "Ponik03"
      ]
    })
  ]
});
