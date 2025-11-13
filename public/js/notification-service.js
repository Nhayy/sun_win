const NotificationService = {
  enabled: false,
  init() {
    this.enabled = StorageService.get('notification_enabled', false);
    Utils.requestNotificationPermission();
  },
  notify(title, body) {
    if (this.enabled) Utils.showNotification(title, body);
  },
  toggle() {
    this.enabled = !this.enabled;
    StorageService.set('notification_enabled', this.enabled);
    if (this.enabled) Utils.requestNotificationPermission();
  }
};
window.NotificationService = NotificationService;
