const MusicPlayer = {
  playlist: [
    { title: "Forget About Her", url: "https://files.catbox.moe/55zufx.mp3" },
    { title: "Kiếp Đỏ Đen Drill Remix", url: "https://files.catbox.moe/932m9b.mp3" },
    { title: "Để Anh Lương Thiện", url: "https://files.catbox.moe/zhsvp3.mp3" }
  ],
  currentIndex: 0,
  audio: null,
  init() {
    this.audio = new Audio();
    console.log('MusicPlayer initialized with', this.playlist.length, 'tracks');
  }
};
window.MusicPlayer = MusicPlayer;
