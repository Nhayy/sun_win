const ReverseLogic = {
  enabled: false,
  cache: {},
  init() {
    this.enabled = StorageService.get('reverse_algorithm', false);
  },
  shouldReverse(phien, confidence) {
    if (!this.enabled) return false;
    if (this.cache[phien] !== undefined) return this.cache[phien];
    const probability = confidence < 60 ? 0.7 : 0.3;
    const result = Math.random() < probability;
    this.cache[phien] = result;
    return result;
  },
  toggle() {
    this.enabled = !this.enabled;
    StorageService.set('reverse_algorithm', this.enabled);
  }
};
window.ReverseLogic = ReverseLogic;
