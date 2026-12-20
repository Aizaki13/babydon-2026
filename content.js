// Все пути считаются от index.html. Фон обложки и фотографии истории независимы.
window.WrappedContent = {
  cover: {
    images: [
      { src: "assets/background/photo_2026-01-13_19-48-56.jpg", position: "50% 46%" },
      { src: "assets/background/photo_2026-07-05_19-02-20.jpg", position: "50% 35%" },
      { src: "assets/background/photo_2026-12-20_16-14-00.jpg", position: "50% 38%" },
      { src: "assets/background/photo_2026-12-20_16-14-46.jpg", position: "50% 44%" },
      { src: "assets/background/photo_2026-12-20_16-17-52.jpg", position: "50% 38%" }
    ]
  },

  music: {
    src: "assets/music/THRILLEЯ (320kbps).mp3",
    volume: 0.6,
    loop: true
  },

  chapters: [
    {
      id: "year",
      title: "Наш 2026",
      slides: [
        { id: "group", type: "image", mode: "scroll", layout: "top", fit: "contain", src: "assets/images/2.jpg", text: "Как прошёл год в нашей группе", position: "50% 50%", theme: "violet" },
        { id: "first-photo", type: "image", mode: "scroll", layout: "bottom", src: "assets/images/3.jpg", text: "Первое фото в 2026", position: "50% 42%", theme: "pink" },
        { id: "hero-intro", type: "image", mode: "scroll", layout: "center", fit: "contain", src: "assets/images/4.jpg", text: "Перейдём к главному герою", position: "50% 50%", theme: "lime" },
        { id: "sanya", type: "image", mode: "tap", layout: "tap", src: "assets/images/5.jpg", position: "50% 40%", theme: "violet", phrases: [
          "В этом году Саня переехал в Чехию",
          "И тут он стал новым человеком"
        ] }
      ]
    }
  ]
};
