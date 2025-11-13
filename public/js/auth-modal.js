const AuthModal = {
  modal: null,
  keyInput: null,
  submitBtn: null,
  errorMsg: null,

  init() {
    this.createModal();
    this.attachEventListeners();
    this.checkSavedKey();
  },

  createModal() {
    const modalHTML = `
      <div id="key-auth-modal">
        <div id="key-auth-content">
          <h2>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 8px;">
              <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10M5 10H19C20.1046 10 21 10.8954 21 12V20C21 21.1046 20.1046 22 19 22H5C3.89543 22 3 21.1046 3 20V12C3 10.8954 3.89543 10 5 10Z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Vui lòng nhập Key
          </h2>
          <div id="key-error-msg"></div>
          <input type="text" id="key-input" placeholder="Nhập API key của bạn..." autocomplete="off">
          <button id="key-submit-btn">Xác nhận</button>
          <button id="key-support-btn">
            <svg class="telegram-icon" viewBox="0 0 24 24" fill="white">
              <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z"/>
            </svg>
            Hỗ trợ
          </button>
        </div>
      </div>
    `;
    document.getElementById('overlay-container').insertAdjacentHTML('beforeend', modalHTML);
    this.modal = document.getElementById('key-auth-modal');
    this.keyInput = document.getElementById('key-input');
    this.submitBtn = document.getElementById('key-submit-btn');
    this.errorMsg = document.getElementById('key-error-msg');
  },

  attachEventListeners() {
    this.submitBtn.addEventListener('click', () => this.handleSubmit());
    this.keyInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.handleSubmit();
    });
    document.getElementById('key-support-btn').addEventListener('click', () => {
      window.open('https://t.me/nhay2606', '_blank');
    });
  },

  async checkSavedKey() {
    const savedKey = StorageService.get('user_api_key', '');
    if (savedKey) {
      this.keyInput.value = savedKey;
      await this.handleSubmit();
    }
  },

  async handleSubmit() {
    const key = this.keyInput.value.trim();
    if (!key) {
      this.showError('Vui lòng nhập key!');
      return;
    }

    this.submitBtn.disabled = true;
    this.submitBtn.textContent = 'Đang xác thực...';

    const result = await APIClient.validateKey(key);

    if (result.success || result.valid) {
      StorageService.set('user_api_key', key);
      StorageService.set('key_info', result);
      this.hide();
      if (window.PredictionWidget) {
        window.PredictionWidget.init();
      }
    } else {
      this.showError(result.message || 'Key không hợp lệ!');
      this.submitBtn.disabled = false;
      this.submitBtn.textContent = 'Xác nhận';
    }
  },

  showError(message) {
    this.errorMsg.textContent = message;
    this.errorMsg.classList.add('show');
    setTimeout(() => this.errorMsg.classList.remove('show'), 5000);
  },

  hide() {
    this.modal.classList.add('hidden');
  },

  show() {
    this.modal.classList.remove('hidden');
  }
};

window.AuthModal = AuthModal;
