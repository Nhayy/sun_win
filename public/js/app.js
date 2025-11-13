// Main Application Controller
(function() {
  'use strict';

  console.log('🚀 Cu-Tools App Starting...');

  // Initialize all services
  AudioManager.init();
  NotificationService.init();
  ReverseLogic.init();
  MoneyManager.init();
  WindowManager.init();
  MusicPlayer.init();

  // Initialize Auth Modal
  AuthModal.init();

  console.log('✅ All services initialized');
  console.log('🔑 Waiting for authentication...');
})();
