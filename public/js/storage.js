// Storage Service - LocalStorage wrapper replacing GM_getValue/GM_setValue
const StorageService = {
  get: function(key, defaultValue) {
    try {
      const value = localStorage.getItem(key);
      return value !== null ? JSON.parse(value) : defaultValue;
    } catch (e) {
      return defaultValue;
    }
  },

  set: function(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage error:', e);
      return false;
    }
  },

  remove: function(key) {
    localStorage.removeItem(key);
  }
};

window.StorageService = StorageService;
