const MoneyManager = {
  enabled: false,
  capital: 0,
  init() {
    this.enabled = StorageService.get('anti_greed', false);
    this.capital = StorageService.get('user_capital', 0);
  },
  calculateBet(confidence) {
    if (!this.enabled || this.capital <= 0) return 0;
    const percentage = confidence >= 75 ? 5 : confidence >= 65 ? 3 : 2;
    return Math.floor(this.capital * percentage / 100);
  },
  toggle() {
    this.enabled = !this.enabled;
    StorageService.set('anti_greed', this.enabled);
  },
  setCapital(amount) {
    this.capital = amount;
    StorageService.set('user_capital', amount);
  }
};
window.MoneyManager = MoneyManager;
