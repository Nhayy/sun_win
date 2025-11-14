const PredictionWidget = {
  wrapper: null,
  phienEl: null,
  duDoanEl: null,
  tiLeEl: null,
  confidenceBar: null,
  confidenceFill: null,
  betAmountDisplay: null,
  lastUpdateTime: null,
  updateTimestamp: null,
  predictionRow: null,
  confidenceRow: null,
  updateInterval: null,
  lastPhien: null,
  pendingPrediction: null,
  isUpdating: false,
  refreshInterval: 3,

  init() {
    this.createWidget();
    this.setupDragging();
    this.startUpdating();
    console.log('PredictionWidget initialized');
  },

  createWidget() {
    const widgetHTML = `
      <div id="advanced-moving-widget-wrapper">
        <img id="widget-speaker-gif" src="https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExYzRjb2Z5a3lrdGUxOTczbjk4cXZncjJlZmdwNGlicHdzdzl6aHZobCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/jY1r8EHyk4Ye9KUOUb/giphy.gif" alt="speaker">
        <div id="widget-info-bubble">
          <div style="text-align: center; margin-top: 8px; margin-bottom: 5px;">
            <div class="cu-tools-title">Cu-Tools</div>
          </div>
          <div style="position: relative; margin-bottom: 8px; margin-top: 5px;">
            <div style="font-size: 13px; opacity: 0.75;">
              Phiên: <span id="data-phien" style="color: #FF69B4; font-weight: 600;">#0000</span>
            </div>
          </div>
          <div id="prediction-row" style="margin-bottom: 5px; position: relative; padding: 3px 4px; border-radius: 6px;">
            <div style="font-size: 10px; opacity: 0.6; margin-bottom: 1px;">Dự đoán</div>
            <div style="font-size: 16px; font-weight: bold; letter-spacing: 0.5px;">
              <span id="data-du-doan" class="blinking-text">...</span>
            </div>
          </div>
          <div id="confidence-row">
            <div style="font-size: 10px; opacity: 0.6; margin-bottom: 2px;">
              Tỉ lệ: <span id="data-ti-le" style="font-weight: 600; color: #FFD700;">...</span>
            </div>
            <div id="confidence-bar" style="display: none; margin: 3px auto 0; max-width: 140px;">
              <div style="background: rgba(0,0,0,0.3); height: 5px; border-radius: 3px; overflow: hidden;">
                <div id="confidence-fill" style="background: linear-gradient(90deg, #4CAF50, #8BC34A); height: 100%; width: 0%; transition: width 0.5s ease;"></div>
              </div>
            </div>
          </div>
          <div id="bet-amount-display" style="display:none; margin-top: 5px; padding-top: 5px; border-top: 1px solid rgba(255,255,255,0.1); font-size: 10px;">
            Đặt: <span class="bet-percentage">...</span>
          </div>
          <div id="last-update-time" style="font-size: 9px; opacity: 0.4; margin-top: 5px; display: none;">
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align: middle; margin-right: 2px;">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 6v6l4 2"/>
            </svg>
            <span id="update-timestamp">--:--</span>
          </div>
        </div>
      </div>
    `;
    document.getElementById('overlay-container').insertAdjacentHTML('beforeend', widgetHTML);
    this.wrapper = document.getElementById('advanced-moving-widget-wrapper');
    this.phienEl = document.getElementById('data-phien');
    this.duDoanEl = document.getElementById('data-du-doan');
    this.tiLeEl = document.getElementById('data-ti-le');
    this.confidenceBar = document.getElementById('confidence-bar');
    this.confidenceFill = document.getElementById('confidence-fill');
    this.betAmountDisplay = document.getElementById('bet-amount-display');
    this.lastUpdateTime = document.getElementById('last-update-time');
    this.updateTimestamp = document.getElementById('update-timestamp');
    this.predictionRow = document.getElementById('prediction-row');
    this.confidenceRow = document.getElementById('confidence-row');
    
    const savedX = StorageService.get('widget_x', 50);
    const savedY = StorageService.get('widget_y', 50);
    this.wrapper.style.left = savedX + 'px';
    this.wrapper.style.top = savedY + 'px';
    
    // Add spin animation style
    if (!document.getElementById('spin-animation-style')) {
      const styleEl = document.createElement('style');
      styleEl.id = 'spin-animation-style';
      styleEl.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
      document.head.appendChild(styleEl);
    }
  },

  setupDragging() {
    let isDragging = false;
    let startX, startY, initialLeft, initialTop;

    const onMouseDown = (e) => {
      // Prevent dragging if clicking on buttons or controls
      if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) {
        return;
      }

      isDragging = true;
      this.wrapper.classList.add('dragging');
      const rect = this.wrapper.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      initialLeft = rect.left;
      initialTop = rect.top;
      e.preventDefault();
      e.stopPropagation();
    };

    const onMouseMove = (e) => {
      if (!isDragging) return;
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      let newLeft = initialLeft + deltaX;
      let newTop = initialTop + deltaY;
      
      const maxLeft = window.innerWidth - this.wrapper.offsetWidth;
      const maxTop = window.innerHeight - this.wrapper.offsetHeight;
      newLeft = Math.max(0, Math.min(newLeft, maxLeft));
      newTop = Math.max(0, Math.min(newTop, maxTop));
      
      this.wrapper.style.left = newLeft + 'px';
      this.wrapper.style.top = newTop + 'px';
      e.preventDefault();
    };

    const onMouseUp = () => {
      if (isDragging) {
        isDragging = false;
        this.wrapper.classList.remove('dragging');
        StorageService.set('widget_x', parseInt(this.wrapper.style.left));
        StorageService.set('widget_y', parseInt(this.wrapper.style.top));
      }
    };

    // Mouse events
    this.wrapper.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    // Touch events for mobile
    this.wrapper.addEventListener('touchstart', (e) => {
      if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) {
        return;
      }

      isDragging = true;
      this.wrapper.classList.add('dragging');
      const rect = this.wrapper.getBoundingClientRect();
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      initialLeft = rect.left;
      initialTop = rect.top;
      e.preventDefault();
    });

    document.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      
      const touch = e.touches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;
      let newLeft = initialLeft + deltaX;
      let newTop = initialTop + deltaY;
      
      const maxLeft = window.innerWidth - this.wrapper.offsetWidth;
      const maxTop = window.innerHeight - this.wrapper.offsetHeight;
      newLeft = Math.max(0, Math.min(newLeft, maxLeft));
      newTop = Math.max(0, Math.min(newTop, maxTop));
      
      this.wrapper.style.left = newLeft + 'px';
      this.wrapper.style.top = newTop + 'px';
      e.preventDefault();
    });

    document.addEventListener('touchend', () => {
      if (isDragging) {
        isDragging = false;
        this.wrapper.classList.remove('dragging');
        StorageService.set('widget_x', parseInt(this.wrapper.style.left));
        StorageService.set('widget_y', parseInt(this.wrapper.style.top));
      }
    });
  },

  async updateData() {
    if (this.isUpdating) {
      console.log('Update already in progress, skipping...');
      return;
    }

    this.isUpdating = true;
    try {
      const data = await APIClient.fetchPrediction();
      if (!data) return;

      const currentPhien = data.phien || 'N/A';

      // Check if phien has changed - NEW SESSION
      if (this.lastPhien !== null && this.lastPhien !== currentPhien) {
        console.log(`New session #${currentPhien} detected. Starting analysis...`);
        
        // Lấy lịch sử dự đoán để phân tích pattern
        const history = await APIClient.fetchPredictionHistory();
        
        // Phân tích pattern và quyết định dự đoán cuối cùng
        const apiPrediction = data.du_doan || 'tai';
        let apiConfidence = 0;
        if (data.ti_le_thang) {
          apiConfidence = parseFloat(data.ti_le_thang.toString().replace('%', ''));
        } else if (data.ti_le) {
          apiConfidence = typeof data.ti_le === 'string' ? parseFloat(data.ti_le.replace('%', '')) : data.ti_le;
        }
        apiConfidence = Math.max(0, Math.min(100, apiConfidence || 0));
        
        // Sử dụng PatternEngine để phân tích
        const analysis = PatternEngine.analyze(history, apiPrediction, apiConfidence);
        console.log(`Pattern Analysis: ${analysis.reason}`);
        
        // Cập nhật data với kết quả phân tích
        if (analysis.shouldOverride) {
          data.du_doan = analysis.finalPrediction;
          console.log(`Overriding API prediction: ${apiPrediction} -> ${analysis.finalPrediction}`);
        }
        data.ti_le = analysis.finalConfidence;
        data.ti_le_thang = analysis.finalConfidence;
        
        // Store pending prediction
        this.pendingPrediction = data;

        // Wait 14 seconds before showing "Đang phân tích..."
        setTimeout(() => {
          if (this.pendingPrediction && this.pendingPrediction.phien === currentPhien) {
            this.showAnalyzingState(currentPhien);

            // Random delay between 15-20 seconds
            const delaySeconds = Math.floor(Math.random() * 6) + 15;
            console.log(`Analyzing... Waiting ${delaySeconds}s before revealing...`);

            setTimeout(() => {
              if (this.pendingPrediction && this.pendingPrediction.phien === currentPhien) {
                this.hideAnalyzingState();
                this.applyPrediction(this.pendingPrediction, true);
                this.lastPhien = currentPhien;
                this.pendingPrediction = null;
              }
            }, delaySeconds * 1000);
          }
        }, 14000);

      } else if (this.pendingPrediction && this.pendingPrediction.phien === currentPhien) {
        // Still processing this session
        console.log('Still processing session #' + currentPhien + ', ignoring...');
        return;
      } else {
        // Same session or first load
        if (this.lastPhien === null) {
          this.lastPhien = currentPhien;
        }
        this.applyPrediction(data);
      }
    } catch (error) {
      console.error('Error in updateData:', error);
    } finally {
      this.isUpdating = false;
    }
  },

  showAnalyzingState(phien) {
    this.phienEl.textContent = '#' + phien;
    
    // Clear old content
    this.duDoanEl.textContent = '';
    this.tiLeEl.textContent = '';
    this.duDoanEl.classList.remove('color-tai', 'color-xiu', 'blinking-text');

    // Hide prediction and confidence rows
    if (this.predictionRow) this.predictionRow.style.display = 'none';
    if (this.confidenceRow) this.confidenceRow.style.display = 'none';
    if (this.confidenceBar) this.confidenceBar.style.display = 'none';

    // Show analyzing indicator
    let analyzingEl = document.getElementById('analyzing-indicator');
    if (!analyzingEl) {
      analyzingEl = document.createElement('div');
      analyzingEl.id = 'analyzing-indicator';
      analyzingEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:4px; animation: spin 1s linear infinite;"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>Đang phân tích...';
      analyzingEl.style.color = '#FF9800';
      analyzingEl.style.fontWeight = '600';
      analyzingEl.style.fontSize = '11px';
      analyzingEl.style.padding = '5px 0';
      analyzingEl.style.textAlign = 'center';
      this.phienEl.parentElement.insertAdjacentElement('afterend', analyzingEl);
    } else {
      analyzingEl.style.display = 'block';
    }
  },

  hideAnalyzingState() {
    const analyzingEl = document.getElementById('analyzing-indicator');
    if (analyzingEl) analyzingEl.style.display = 'none';
    
    if (this.predictionRow) this.predictionRow.style.display = '';
    if (this.confidenceRow) this.confidenceRow.style.display = '';
  },

  applyPrediction(data, isNewSession = false) {
    const phien = data.phien || 'N/A';
    let prediction = data.du_doan || 'N/A';
    
    // Parse confidence
    let confidence = 0;
    if (data.ti_le_thang) {
      confidence = parseFloat(data.ti_le_thang.toString().replace('%', ''));
    } else if (data.ti_le) {
      confidence = typeof data.ti_le === 'string' ? parseFloat(data.ti_le.replace('%', '')) : data.ti_le;
    }
    confidence = Math.max(0, Math.min(100, confidence || 0));

    this.phienEl.textContent = '#' + phien;
    
    // Normalize prediction format
    if (prediction === 'Tài') prediction = 'tai';
    if (prediction === 'Xỉu') prediction = 'xiu';
    
    const reversed = ReverseLogic.shouldReverse(phien, confidence);
    if (reversed) {
      prediction = prediction === 'tai' ? 'xiu' : 'tai';
    }

    // Display prediction
    const status = data.kq_du_doan || '';
    if (status === 'dang_doi') {
      this.duDoanEl.textContent = (prediction === 'tai' ? 'TÀI' : 'XỈU');
      this.duDoanEl.classList.remove('color-tai', 'color-xiu');
      this.duDoanEl.classList.add('color-' + prediction, 'blinking-text');
    } else if (status === 'dung') {
      this.duDoanEl.textContent = (prediction === 'tai' ? 'TÀI' : 'XỈU');
      this.duDoanEl.classList.remove('color-tai', 'color-xiu', 'blinking-text');
      this.duDoanEl.classList.add('color-' + prediction);
    } else if (status === 'sai') {
      this.duDoanEl.textContent = (prediction === 'tai' ? 'TÀI' : 'XỈU');
      this.duDoanEl.classList.remove('color-tai', 'color-xiu', 'blinking-text');
      this.duDoanEl.classList.add('color-' + prediction);
    } else {
      this.duDoanEl.textContent = (prediction === 'tai' ? 'TÀI' : 'XỈU');
      this.duDoanEl.classList.remove('color-tai', 'color-xiu', 'blinking-text');
      this.duDoanEl.classList.add('color-' + prediction);
    }
    
    this.tiLeEl.textContent = confidence + '%';
    this.updateProfessionalFeatures(confidence);

    // Play notification for new sessions
    if (isNewSession) {
      AudioManager.playNotification();
      NotificationService.notify('Dự đoán mới #' + phien, prediction.toUpperCase() + ' - ' + confidence + '%');
    }
  },

  updateProfessionalFeatures(confidence) {
    if (this.updateTimestamp && this.lastUpdateTime) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      this.updateTimestamp.textContent = timeStr;
      this.lastUpdateTime.style.display = 'block';
    }

    if (this.confidenceBar && this.confidenceFill) {
      this.confidenceBar.style.display = 'block';
      setTimeout(() => {
        this.confidenceFill.style.width = confidence + '%';
      }, 100);
    }

    if (MoneyManager && MoneyManager.enabled && MoneyManager.capital > 0) {
      const betAmount = MoneyManager.calculateBet(confidence);
      const betPercent = ((betAmount / MoneyManager.capital) * 100).toFixed(1);
      const betPercentageSpan = this.betAmountDisplay.querySelector('.bet-percentage');
      if (betPercentageSpan) {
        betPercentageSpan.textContent = `${this.formatMoney(betAmount)}đ (${betPercent}%)`;
        this.betAmountDisplay.style.display = 'block';
      }
    } else {
      this.betAmountDisplay.style.display = 'none';
    }
  },

  formatMoney(amount) {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  },

  startUpdating() {
    this.updateData();
    this.updateInterval = setInterval(() => {
      this.updateData();
    }, this.refreshInterval * 1000);
  },

  stopUpdating() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }
};

window.PredictionWidget = PredictionWidget;
