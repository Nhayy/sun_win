const AudioManager = {
  enabled: false,
  init() {
    this.enabled = StorageService.get('sound_enabled', false);
  },
  playNotification() {
    if (this.enabled) Utils.playSound(800, 200);
  },
  toggle() {
    this.enabled = !this.enabled;
    StorageService.set('sound_enabled', this.enabled);
  }
};
window.AudioManager = AudioManager;
