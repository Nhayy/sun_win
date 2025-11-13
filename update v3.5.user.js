// ==UserScript==
// @name         TOOLS-CU TÀI XỈU SUN.WIN V3.5
// @namespace    http://tampermonkey.net/
// @version      3.5
// @description  Dự đoán tài xỉu với thuật toán nâng cao - Yêu cầu xác thực key
// @author       dev by nhayy
// @icon         https://www.onlinesbi.in.net/wp-content/uploads/logo.jpg
// @match        https://web.sunwin.sx/*
// @connect      tool-tx-789.onrender.com
// @connect      api-key-sdhd.onrender.com
// @grant        GM_addStyle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @run-at       document-idle
// ==/UserScript==


(function () {
  'use strict';

  const YOUR_GIF_URL =
    'https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExYzRjb2Z5a3lrdGUxOTczbjk4cXZncjJlZmdwNGlicHdzdzl6aHZobCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/jY1r8EHyk4Ye9KUOUb/giphy.gif';
  const apiUrl = 'https://tool-tx-789.onrender.com/api/sunwin/prediction';
  const predictionHistoryUrl = 'https://tool-tx-789.onrender.com/api/sunwin/prediction-history';
  const keyValidationUrl = 'https://api-key-sdhd.onrender.com/api/validate';

  let isHorizontalLayout = GM_getValue('widget_layout_horizontal', true);
  let userKey = GM_getValue('user_api_key', '');
  let keyInfo = GM_getValue('key_info', null);

  // Settings state
  let reverseAlgorithm = GM_getValue('reverse_algorithm', false);
  let antiGreed = GM_getValue('anti_greed', false);
  let userCapital = GM_getValue('user_capital', 0);
  let soundEnabled = GM_getValue('sound_enabled', false);
  let notificationEnabled = GM_getValue('notification_enabled', false);
  let refreshInterval = GM_getValue('refresh_interval', 3);
  let currentBetAmount = 0;
  let predictionHistory = [];
  let reverseCache = {}; // Cache reverse decisions per phien
  let updateIntervalId = null;
  let historyRefreshIntervalId = null;
  let lastNotifiedPhien = null;
  let lastPhien = null; // Track last phien for change detection
  let pendingPrediction = null; // Store pending prediction data during delay
  let darkMode = GM_getValue('dark_mode', false);
  let fastMode = GM_getValue('fast_mode', false);
  let voiceEnabled = GM_getValue('voice_enabled', false);
  let profitTarget = GM_getValue('profit_target', 0);
  let currentProfit = GM_getValue('current_profit', 0);
  let totalBets = GM_getValue('total_bets', 0);
  let patternDetection = GM_getValue('pattern_detection', true);
  let hotstreakThreshold = 5;
  let primaryColor = GM_getValue('primary_color', '#667eea');
  let secondaryColor = GM_getValue('secondary_color', '#764ba2');
  let gifSize = GM_getValue('gif_size', 120);
  let animationsEnabled = GM_getValue('animations_enabled', true);
  let stopLossLimit = GM_getValue('stop_loss_limit', 0);
  let betStrategy = GM_getValue('bet_strategy', 'moderate');
  let minConfidence = GM_getValue('min_confidence', 60);

  // CSS cho modal xác thực key
  GM_addStyle(`
    #key-auth-modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.8);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 2147483647;
      font-family: Arial, sans-serif;
    }
    #key-auth-modal.hidden {
      display: none;
    }
    #key-auth-content {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 30px;
      border-radius: 15px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
      max-width: 400px;
      width: 90%;
      color: white;
    }
    #key-auth-content h2 {
      margin: 0 0 20px 0;
      font-size: 24px;
      text-align: center;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
    }
    #key-auth-content input {
      width: 100%;
      padding: 12px;
      margin-bottom: 15px;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      box-sizing: border-box;
      background-color: rgba(255, 255, 255, 0.9);
    }
    #key-auth-content input:focus {
      outline: none;
      box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.3);
    }
    #key-auth-content button {
      width: 100%;
      padding: 12px;
      margin-bottom: 10px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.3s ease;
    }
    #key-submit-btn {
      background-color: #4CAF50;
      color: white;
    }
    #key-submit-btn:hover {
      background-color: #45a049;
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    }
    #key-submit-btn:disabled {
      background-color: #cccccc;
      cursor: not-allowed;
      transform: none;
    }
    #key-support-btn {
      background-color: #0088cc;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px;
    }
    #key-support-btn:hover {
      background-color: #006699;
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    }
    #key-error-msg {
      color: #ffcccc;
      background-color: rgba(255, 0, 0, 0.2);
      padding: 10px;
      border-radius: 8px;
      margin-bottom: 10px;
      text-align: center;
      font-size: 14px;
      display: none;
    }
    #key-error-msg.show {
      display: block;
    }
    #key-info-display {
      background-color: rgba(255, 255, 255, 0.1);
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 15px;
      display: none;
    }
    #key-info-display.show {
      display: block;
    }
    #key-info-display p {
      margin: 6px 0;
      font-size: 13px;
      line-height: 1.8;
    }
    #key-info-display strong {
      color: #ffd700;
      min-width: 110px;
      display: inline-block;
    }
    .telegram-icon {
      width: 20px;
      height: 20px;
      vertical-align: middle;
    }

    #advanced-moving-widget-wrapper {
      position: fixed;
      display: flex;
      align-items: flex-end;
      z-index: 2147483646;
      cursor: grab;
      font-family: Arial, sans-serif;
      left: ${Number(GM_getValue('widget_x', 50))}px;
      top: ${Number(GM_getValue('widget_y', 50))}px;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      touch-action: none;
    }
    #advanced-moving-widget-wrapper.hidden {
      display: none;
    }
    #advanced-moving-widget-wrapper.dragging {
      cursor: grabbing !important;
      opacity: 0.95;
    }
    #advanced-moving-widget-wrapper.vertical-layout {
      flex-direction: column;
      align-items: center;
    }
    #widget-speaker-gif {
      width: 150px;
      height: auto;
      -webkit-user-drag: none;
      user-select: none;
    }
    #widget-info-bubble {
      background: linear-gradient(135deg, rgba(30, 30, 40, 0.95), rgba(20, 20, 30, 0.95));
      border: 2px solid transparent;
      border-radius: 16px;
      padding: 6px 10px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.3);
      position: relative;
      min-width: 140px;
      max-width: 160px;
      margin-left: 10px;
      color: #e0e0e0;
      font-size: 12px;
      overflow: visible;
      backdrop-filter: blur(10px);
      text-align: center;
    }
    #widget-info-bubble::before {
      content: '';
      position: absolute;
      top: -2px;
      left: -2px;
      right: -2px;
      bottom: -2px;
      background: linear-gradient(45deg, 
        #ff0000, #ff7300, #fffb00, #48ff00, 
        #00ffd5, #002bff, #7a00ff, #ff00c8, #ff0000
      );
      border-radius: 16px;
      z-index: -1;
      background-size: 400%;
      opacity: 0.8;
    }
    @keyframes rainbowBorder {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    #widget-info-bubble::before {
      animation: rainbowBorder 5s ease-in-out infinite;
    }
    #advanced-moving-widget-wrapper.vertical-layout #widget-info-bubble {
      margin-left: 0;
      margin-top: 10px;
    }
    .cu-tools-title {
      font-size: 14px;
      font-weight: bold;
      background: linear-gradient(90deg, #ff0000, #ff7300, #fffb00, #48ff00, #00ffd5, #002bff, #7a00ff, #ff00c8, #ff0000);
      background-size: 200%;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: rainbowText 3s linear infinite;
      letter-spacing: 1px;
    }
    @keyframes rainbowText {
      0% { background-position: 0% 50%; }
      100% { background-position: 200% 50%; }
    }
    #prediction-row::before {
      content: '';
      position: absolute;
      top: -2px;
      left: -2px;
      right: -2px;
      bottom: -2px;
      background: linear-gradient(45deg, 
        #ff0000, #ff7300, #fffb00, #48ff00, 
        #00ffd5, #002bff, #7a00ff, #ff00c8, #ff0000
      );
      border-radius: 6px;
      z-index: -1;
      background-size: 400%;
      opacity: 0.6;
      animation: rainbowBorder 5s ease-in-out infinite;
    }
    #widget-controls {
      position: absolute;
      top: 5px;
      left: 5px;
      right: 5px;
      display: flex;
      justify-content: space-between;
      z-index: 10;
      pointer-events: auto;
    }
    #widget-controls button {
      background: none;
      border: none;
      cursor: pointer;
      padding: 2px;
      min-width: 44px;
      min-height: 44px;
      color: #666;
      transition: color 0.2s ease-in-out, transform .05s;
      pointer-events: auto;
      position: relative;
      z-index: 10;
    }
    #widget-controls button:hover { color: #007bff; }
    #widget-controls button:active { transform: scale(0.98); }

    .blinking-text { animation: blinker 1s linear infinite; }
    @keyframes blinker { 50% { opacity: 0.4; } }

    .color-tai { 
      color: #2196F3; 
      font-weight: bold;
      text-shadow: 0 0 10px rgba(33, 150, 243, 0.8), 0 0 20px rgba(33, 150, 243, 0.5);
      animation: glowTai 1.5s ease-in-out infinite, blinkTaiXiu 1s ease-in-out infinite;
      margin-top: -2px;
    }
    .color-xiu { 
      color: #FF5252; 
      font-weight: bold;
      text-shadow: 0 0 10px rgba(255, 82, 82, 0.8), 0 0 20px rgba(255, 82, 82, 0.5);
      animation: glowXiu 1.5s ease-in-out infinite, blinkTaiXiu 1s ease-in-out infinite;
      margin-top: -2px;
    }
    @keyframes glowTai {
      0%, 100% { 
        text-shadow: 0 0 10px rgba(33, 150, 243, 0.8), 0 0 20px rgba(33, 150, 243, 0.5);
        transform: scale(1);
      }
      50% { 
        text-shadow: 0 0 20px rgba(33, 150, 243, 1), 0 0 30px rgba(33, 150, 243, 0.8);
        transform: scale(1.05);
      }
    }
    @keyframes glowXiu {
      0%, 100% { 
        text-shadow: 0 0 10px rgba(255, 82, 82, 0.8), 0 0 20px rgba(255, 82, 82, 0.5);
        transform: scale(1);
      }
      50% { 
        text-shadow: 0 0 20px rgba(255, 82, 82, 1), 0 0 30px rgba(255, 82, 82, 0.8);
        transform: scale(1.05);
      }
    }
    @keyframes blinkTaiXiu {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }

    #settings-dropdown {
      position: fixed;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.3);
      min-width: 300px;
      max-width: 350px;
      max-height: 500px;
      overflow-y: auto;
      padding: 15px;
      z-index: 10001;
      display: none;
      color: white;
      font-size: 13px;
      cursor: move;
      user-select: none;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.2s ease-out, visibility 0.2s ease-out;
    }
    #settings-dropdown.show {
      display: block;
      opacity: 1;
      visibility: visible;
      animation: slideIn 0.2s ease-out;
    }
    #settings-dropdown.dragging-settings {
      cursor: grabbing !important;
      opacity: 0.95;
    }
    #settings-dropdown-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 10px;
      margin-bottom: 10px;
      border-bottom: 2px solid rgba(255,255,255,0.2);
      cursor: move;
    }
    #settings-dropdown-header h3 {
      margin: 0;
      font-size: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    #settings-close-btn {
      background: rgba(255,255,255,0.2);
      border: none;
      min-width: 44px;
      min-height: 44px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 18px;
      transition: all 0.2s;
    }
    #settings-close-btn:hover {
      background: rgba(255,255,255,0.3);
      transform: rotate(90deg);
    }
    @keyframes slideIn {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    #settings-dropdown::-webkit-scrollbar {
      width: 6px;
    }
    #settings-dropdown::-webkit-scrollbar-track {
      background: rgba(255,255,255,0.1);
      border-radius: 3px;
    }
    #settings-dropdown::-webkit-scrollbar-thumb {
      background: rgba(255,255,255,0.3);
      border-radius: 3px;
    }
    #settings-dropdown::-webkit-scrollbar-thumb:hover {
      background: rgba(255,255,255,0.5);
    }
    .history-item {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      font-size: 12px;
    }
    .history-item:last-child {
      border-bottom: none;
    }
    .trend-chart {
      position: relative;
      height: 120px;
      margin: 10px 0;
      background: rgba(0,0,0,0.1);
      padding: 15px;
      border-radius: 8px;
    }
    .trend-chart canvas {
      width: 100%;
      height: 100%;
    }
    .trend-bar {
      display: none;
    }
    .trend-bar.xiu {
      display: none;
    }
    .trend-bar:hover {
      display: none;
    }
    .pattern-alert {
      background: linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%);
      padding: 12px;
      border-radius: 8px;
      margin: 8px 0;
      font-weight: bold;
      text-align: center;
      animation: pulse 2s infinite;
      box-shadow: 0 4px 15px rgba(255,107,107,0.4);
    }
    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.02); }
    }
    .hotstreak-indicator {
      background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
      color: #000;
      padding: 10px;
      border-radius: 8px;
      margin: 8px 0;
      font-weight: bold;
      text-align: center;
      box-shadow: 0 0 20px rgba(255,215,0,0.5);
      animation: glow 1.5s infinite;
    }
    @keyframes glow {
      0%, 100% { box-shadow: 0 0 20px rgba(255,215,0,0.5); }
      50% { box-shadow: 0 0 30px rgba(255,215,0,0.8); }
    }
    .profit-tracker {
      background: rgba(76,175,80,0.2);
      padding: 10px;
      border-radius: 8px;
      margin: 8px 0;
      border-left: 4px solid #4CAF50;
    }
    .profit-tracker.negative {
      background: rgba(244,67,54,0.2);
      border-left-color: #F44336;
    }
    body.dark-mode {
      background: #1a1a1a !important;
      color: #e0e0e0 !important;
    }
    .dark-mode #widget-info-bubble {
      background: linear-gradient(135deg, rgba(30, 30, 40, 0.95), rgba(20, 20, 30, 0.95)) !important;
      border-color: rgba(100, 150, 255, 0.3) !important;
      color: #e0e0e0 !important;
    }
    .dark-mode #settings-dropdown {
      background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%) !important;
    }
    .fast-mode-indicator {
      position: absolute;
      top: -10px;
      right: -10px;
      background: #FF4444;
      color: white;
      padding: 4px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: bold;
      animation: fastBlink 0.5s infinite;
    }
    @keyframes fastBlink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
    .speech-bubble {
      position: absolute;
      bottom: 120%;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.9);
      color: white;
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 12px;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.3s;
    }
    .speech-bubble.show {
      opacity: 1;
    }
    .speech-bubble::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border: 6px solid transparent;
      border-top-color: rgba(0,0,0,0.9);
    }
    .accuracy-bar {
      background: rgba(255,255,255,0.2);
      height: 20px;
      border-radius: 10px;
      overflow: hidden;
      margin: 5px 0;
      position: relative;
    }
    .accuracy-fill {
      background: linear-gradient(90deg, #4CAF50, #8BC34A);
      height: 100%;
      transition: width 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: bold;
    }
    /* Category Styles */
    .settings-category {
      margin-bottom: 8px;
      border-radius: 8px;
      overflow: hidden;
      background: rgba(255,255,255,0.05);
    }
    .category-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 15px;
      cursor: pointer;
      background: rgba(255,255,255,0.1);
      transition: all 0.2s;
      font-weight: bold;
      font-size: 12px;
      letter-spacing: 0.5px;
    }
    .category-header:hover {
      background: rgba(255,255,255,0.15);
    }
    .category-header svg:not(.chevron) {
      flex-shrink: 0;
    }
    .category-header span {
      flex: 1;
    }
    .category-header .chevron {
      flex-shrink: 0;
      transition: transform 0.3s;
    }
    .category-header.collapsed .chevron {
      transform: rotate(-90deg);
    }
    .category-content {
      max-height: 3000px;
      overflow: hidden;
      transition: max-height 0.3s ease-out;
    }
    .category-content.collapsed {
      max-height: 0;
    }
    .settings-section {
      margin-bottom: 12px;
      padding: 12px 15px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .settings-section:last-child {
      border-bottom: none;
      margin-bottom: 0;
      padding-bottom: 0;
    }
    .settings-title {
      font-weight: bold;
      margin-bottom: 8px;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .toggle-container {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
    }
    .toggle-switch {
      position: relative;
      width: 48px;
      height: 24px;
      background: rgba(255,255,255,0.2);
      border-radius: 12px;
      cursor: pointer;
      transition: background 0.3s, box-shadow 0.3s, transform 0.1s;
      flex-shrink: 0;
    }
    .toggle-switch:hover {
      background: rgba(255,255,255,0.3);
      box-shadow: 0 0 8px rgba(255,255,255,0.3);
    }
    .toggle-switch:active {
      transform: scale(0.95);
    }
    .toggle-switch.active {
      background: #4CAF50;
      box-shadow: 0 0 12px rgba(76,175,80,0.5);
    }
    .toggle-switch.active:hover {
      background: #45a049;
      box-shadow: 0 0 16px rgba(76,175,80,0.7);
    }
    .toggle-slider {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 20px;
      height: 20px;
      background: white;
      border-radius: 50%;
      transition: transform 0.3s ease, box-shadow 0.3s;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .toggle-switch.active .toggle-slider {
      transform: translateX(24px);
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    }
    .settings-input {
      width: 100%;
      padding: 8px;
      border: none;
      border-radius: 6px;
      margin-top: 5px;
      font-size: 13px;
      box-sizing: border-box;
    }
    .settings-info {
      background: rgba(255,255,255,0.15);
      padding: 10px;
      border-radius: 8px;
      margin-top: 8px;
      font-size: 12px;
      line-height: 1.6;
    }
    .settings-info div {
      margin: 4px 0;
    }
    .settings-button {
      width: 100%;
      padding: 8px;
      background: rgba(255,255,255,0.2);
      border: none;
      border-radius: 6px;
      color: white;
      font-weight: bold;
      cursor: pointer;
      margin-top: 8px;
      transition: all 0.2s;
    }
    .settings-button:hover {
      background: rgba(255,255,255,0.3);
      transform: translateY(-1px);
    }
    .settings-button:active {
      transform: translateY(0);
    }
    .bet-percentage {
      color: #ffd700;
      font-weight: bold;
    }

    /* Draggable Window System */
    .draggable-window {
      position: fixed;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.4);
      min-width: 300px;
      max-width: 600px;
      max-height: 80vh;
      overflow: hidden;
      z-index: 10000;
      display: none;
      color: white;
      font-size: 13px;
      user-select: none;
      opacity: 0;
      transform: scale(0.95);
      transition: opacity 0.2s ease-out, transform 0.2s ease-out;
    }
    .draggable-window.show {
      display: flex;
      flex-direction: column;
    }
    .draggable-window.visible {
      opacity: 1;
      transform: scale(1);
    }
    .draggable-window.minimized {
      max-height: 50px;
      overflow: hidden;
    }
    .draggable-window.pinned {
      box-shadow: 0 0 0 2px #FFD700, 0 8px 24px rgba(0,0,0,0.4);
    }
    .window-title-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 15px;
      background: rgba(0,0,0,0.2);
      cursor: move;
      border-radius: 12px 12px 0 0;
      min-height: 44px;
      touch-action: none;
    }
    .window-title {
      font-size: 16px;
      font-weight: bold;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .window-controls {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .window-btn {
      background: rgba(255,255,255,0.2);
      border: none;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      transition: all 0.2s;
      min-width: 32px;
      min-height: 32px;
      padding: 0;
    }
    .window-btn:hover {
      background: rgba(255,255,255,0.3);
      transform: scale(1.1);
    }
    .window-btn:active {
      transform: scale(0.95);
    }
    .window-btn.pinned {
      background: #FFD700;
      color: #333;
    }
    .window-content {
      padding: 15px;
      overflow-y: auto;
      flex: 1;
    }
    .window-content::-webkit-scrollbar {
      width: 6px;
    }
    .window-content::-webkit-scrollbar-track {
      background: rgba(255,255,255,0.1);
      border-radius: 3px;
    }
    .window-content::-webkit-scrollbar-thumb {
      background: rgba(255,255,255,0.3);
      border-radius: 3px;
    }
    .window-content::-webkit-scrollbar-thumb:hover {
      background: rgba(255,255,255,0.5);
    }

    /* Music Player Styles - Enhanced */
    .music-player-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .music-selector {
      background: rgba(0,0,0,0.2);
      padding: 15px;
      border-radius: 10px;
    }
    .music-selector label {
      display: block;
      margin-bottom: 8px;
      font-weight: bold;
      font-size: 13px;
      opacity: 0.9;
    }
    .music-selector select {
      width: 100%;
      padding: 12px 15px;
      border: 2px solid rgba(255,255,255,0.2);
      border-radius: 8px;
      font-size: 14px;
      background: rgba(255,255,255,0.1);
      color: white;
      cursor: pointer;
      transition: all 0.2s;
    }
    .music-selector select:hover {
      border-color: rgba(255,255,255,0.4);
      background: rgba(255,255,255,0.15);
    }
    .music-selector select:focus {
      outline: none;
      border-color: #4CAF50;
      box-shadow: 0 0 0 3px rgba(76,175,80,0.2);
    }
    .music-selector option {
      background: #2c3e50;
      color: white;
      padding: 10px;
    }
    .now-playing {
      text-align: center;
      padding: 15px;
      background: linear-gradient(135deg, rgba(76,175,80,0.2) 0%, rgba(33,150,243,0.2) 100%);
      border-radius: 10px;
      font-size: 15px;
      font-weight: 600;
      border: 2px solid rgba(255,255,255,0.1);
    }
    .music-controls {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 15px;
      padding: 20px;
      background: rgba(0,0,0,0.2);
      border-radius: 12px;
    }
    .music-control-btn {
      background: rgba(255,255,255,0.15);
      border: 2px solid rgba(255,255,255,0.2);
      width: 50px;
      height: 50px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      transition: all 0.3s ease;
      min-width: 50px;
      min-height: 50px;
    }
    .music-control-btn:hover {
      background: rgba(255,255,255,0.25);
      transform: scale(1.1);
      border-color: rgba(255,255,255,0.4);
    }
    .music-control-btn:active {
      transform: scale(0.95);
    }
    .music-control-btn.play {
      background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
      border-color: #4CAF50;
      width: 60px;
      height: 60px;
      box-shadow: 0 4px 15px rgba(76,175,80,0.3);
    }
    .music-control-btn.play:hover {
      background: linear-gradient(135deg, #45a049 0%, #4CAF50 100%);
      box-shadow: 0 6px 20px rgba(76,175,80,0.4);
    }
    .progress-container {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 0 10px;
    }
    .progress-bar {
      width: 100%;
      height: 6px;
      background: rgba(255,255,255,0.2);
      border-radius: 3px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
    }
    .progress-bar:hover {
      height: 8px;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #4CAF50 0%, #8BC34A 100%);
      border-radius: 3px;
      transition: width 0.1s linear;
      position: relative;
    }
    .progress-fill::after {
      content: '';
      position: absolute;
      right: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 12px;
      height: 12px;
      background: white;
      border-radius: 50%;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
      opacity: 0;
      transition: opacity 0.2s;
    }
    .progress-bar:hover .progress-fill::after {
      opacity: 1;
    }
    .progress-time {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      opacity: 0.7;
    }
    .volume-control {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 15px;
      background: rgba(0,0,0,0.15);
      border-radius: 8px;
    }
    .volume-control svg {
      flex-shrink: 0;
    }
    .volume-control input[type="range"] {
      flex: 1;
      height: 6px;
      -webkit-appearance: none;
      background: rgba(255,255,255,0.2);
      border-radius: 3px;
      outline: none;
    }
    .volume-control input[type="range"]::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 14px;
      height: 14px;
      background: white;
      border-radius: 50%;
      cursor: pointer;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .volume-control input[type="range"]::-moz-range-thumb {
      width: 14px;
      height: 14px;
      background: white;
      border-radius: 50%;
      cursor: pointer;
      border: none;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .volume-display {
      min-width: 40px;
      text-align: right;
      font-size: 13px;
      font-weight: 600;
    }

    /* Mobile Optimizations */
    @media (max-width: 768px) {
      .draggable-window {
        max-width: 95vw;
        max-height: 90vh;
      }
      .window-btn, .music-control-btn {
        min-width: 44px;
        min-height: 44px;
      }
      .toggle-switch {
        min-width: 48px;
        min-height: 28px;
      }
    }
  `);

  // Tạo modal xác thực key
  const keyAuthModalHTML = `
    <div id="key-auth-modal">
      <div id="key-auth-content">
        <h2>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 8px;">
            <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10M5 10H19C20.1046 10 21 10.8954 21 12V20C21 21.1046 20.1046 22 19 22H5C3.89543 22 3 21.1046 3 20V12C3 10.8954 3.89543 10 5 10Z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          Vui lòng nhập Key
        </h2>
        <div id="key-error-msg"></div>
        <div id="key-info-display">
          <p><strong>Thông tin Key:</strong> <span id="key-status-display"></span></p>
          <p><strong>Thời gian:</strong> <span id="key-time-display"></span></p>
          <p><strong>Địa chỉ IP:</strong> <span id="key-ip-display"></span></p>
          <p><strong>Số thiết bị:</strong> <span id="key-devices-display"></span></p>
        </div>
        <div style="display: flex; gap: 8px;">
          <input type="text" id="key-input" placeholder="Nhập API key của bạn..." autocomplete="off" style="flex: 1;">
          <button id="key-paste-btn" title="Dán key từ clipboard" style="width: auto; padding: 12px 20px; background-color: #FF9800;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 4px;">
              <path d="M9 5H7C5.89543 5 5 5.89543 5 7V19C5 20.1046 5.89543 21 7 21H17C18.1046 21 19 20.1046 19 19V7C19 5.89543 18.1046 5 17 5H15M9 5C9 6.10457 9.89543 7 11 7H13C14.1046 7 15 6.10457 15 5M9 5C9 3.89543 9.89543 3 11 3H13C14.1046 3 15 3.89543 15 5" stroke="white" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Dán
          </button>
        </div>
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

  // Tạo widget chính
  const containerHTML = `
    <div id="advanced-moving-widget-wrapper" class="hidden" aria-label="TX Widget" role="dialog">
      <img id="widget-speaker-gif" src="${YOUR_GIF_URL}" alt="speaker gif" draggable="false">
      <div id="widget-info-bubble">
        <div id="widget-controls" data-nodrag="1">
          <button id="btn-rotate" title="Xoay bố cục" type="button" style="margin-left: -10px;">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93h2c0 2.65 1.63 4.96 4 6.02v-2.02l4 3.99-4 4v-2.02c-2.37-1.06-4-3.37-4-6.02H4c0-4.08 3.05-7.44 7-7.93V3h1.93c3.95.49 7 3.85 7 7.93h-2c0-2.65-1.63-4.96-4-6.02v2.02l-4-3.99 4-4v2.02z"/>
            </svg>
          </button>
          <button id="btn-settings" title="Cài đặt" type="button" style="margin-right: -10px;">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path fill="currentColor" d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/>
              <circle cx="6" cy="7" r="1.5" fill="currentColor"/>
              <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
              <circle cx="18" cy="17" r="1.5" fill="currentColor"/>
            </svg>
          </button>
        </div>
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

      <div id="settings-dropdown" data-nodrag="1">
          <div id="settings-dropdown-header">
            <h3>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style="vertical-align: middle;">
                <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>
                <path d="M12 1V3M12 21V23M4.22 4.22L5.64 5.64M18.36 18.36L19.78 19.78M1 12H3M21 12H23M4.22 19.78L5.64 18.36M18.36 5.64L19.78 4.22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
              Cấu hình Pro
            </h3>
            <button id="settings-close-btn" type="button">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <!-- GENERAL SETTINGS -->
          <div class="settings-category">
            <div class="category-header collapsed" data-category="general">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7L12 12L22 7L12 2Z"/>
                <path d="M2 17L12 22L22 17"/>
                <path d="M2 12L12 17L22 12"/>
              </svg>
              <span>CÀI ĐẶT CHUNG</span>
              <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9L12 15L18 9"/>
              </svg>
            </div>
            <div class="category-content collapsed" data-category-content="general">

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M4 9L9 4M9 4L14 9M9 4V20M20 15L15 20M15 20L10 15M15 20V4" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Đảo ngược thuật toán
                  </span>
                  <div class="toggle-switch" id="toggle-reverse">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Tự động đảo ngược dự đoán dựa trên độ chắc chắn</div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M15 17H20L18.5951 15.5951C18.2141 15.2141 18 14.6973 18 14.1585V11C18 8.38757 16.3304 6.16509 14 5.34142V5C14 3.89543 13.1046 3 12 3C10.8954 3 10 3.89543 10 5V5.34142C7.66962 6.16509 6 8.38757 6 11V14.1585C6 14.6973 5.78595 15.2141 5.40493 15.5951L4 17H9M15 17V18C15 19.6569 13.6569 21 12 21C10.3431 21 9 19.6569 9 18V17M15 17H9" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Âm thanh thông báo
                  </span>
                  <div class="toggle-switch" id="toggle-sound">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M10 5C10 3.89543 10.8954 3 12 3C13.1046 3 14 3.89543 14 5V5.34142C16.3304 6.16509 18 8.38757 18 11V14.1585C18 14.6973 18.2141 15.2141 18.5951 15.5951L21 18H3L5.40493 15.5951C5.78595 15.2141 6 14.6973 6 14.1585V11C6 8.38757 7.66962 6.16509 10 5.34142V5Z" stroke="currentColor" stroke-width="2"/>
                      <path d="M9 18C9 19.6569 10.3431 21 12 21C13.6569 21 15 19.6569 15 18" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Thông báo Desktop
                  </span>
                  <div class="toggle-switch" id="toggle-notification">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Nhận thông báo khi có dự đoán mới</div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Dark Mode
                  </span>
                  <div class="toggle-switch" id="toggle-dark">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Fast Mode (1-2s)
                  </span>
                  <div class="toggle-switch" id="toggle-fast">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Cập nhật cực nhanh cho trader chuyên nghiệp</div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M12 2C13.1046 2 14 2.89543 14 4V12C14 13.1046 13.1046 14 12 14C10.8954 14 10 13.1046 10 12V4C10 2.89543 10.8954 2 12 2Z" stroke="currentColor" stroke-width="2"/>
                      <path d="M17 10V12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12V10M12 17V22M8 22H16" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Giọng nói thông báo
                  </span>
                  <div class="toggle-switch" id="toggle-voice">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Đọc dự đoán bằng giọng nói</div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M23 12C23 5.92487 18.0751 1 12 1C5.92487 1 1 5.92487 1 12C1 18.0751 5.92487 23 12 23C15.0902 23 17.8568 21.6054 19.6569 19.3945M12 5V12L15.5 14" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Tự động cập nhật
                </label>
                <input type="number" id="refresh-interval" class="settings-input" placeholder="Giây (mặc định 3s)" min="1" max="60" value="3">
                <button id="save-interval-btn" class="settings-button">Lưu khoảng thời gian</button>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" stroke-width="2"/>
                      <path d="M12 6V12L16 14" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Hiệu ứng animation
                  </span>
                  <div class="toggle-switch" id="toggle-animations">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Bật/tắt hiệu ứng chuyển động</div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M4 16L9 11L13 15L20 8" stroke="currentColor" stroke-width="2"/>
                    <circle cx="4" cy="16" r="2" fill="currentColor"/>
                    <circle cx="9" cy="11" r="2" fill="currentColor"/>
                    <circle cx="13" cy="15" r="2" fill="currentColor"/>
                    <circle cx="20" cy="8" r="2" fill="currentColor"/>
                  </svg>
                  Kích thước GIF
                </label>
                <input type="range" id="gif-size-slider" class="settings-input" min="80" max="200" value="120" step="10" style="width: 100%; padding: 8px 0;">
                <div style="text-align:center; margin-top:5px; font-size:13px; font-weight:bold;"><span id="gif-size-display">120</span>px</div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M7 21C5.89543 21 5 20.1046 5 19C5 17.8954 5.89543 17 7 17C8.10457 17 9 17.8954 9 19C9 20.1046 8.10457 21 7 21Z" stroke="currentColor" stroke-width="2"/>
                    <path d="M17 12C15.8954 12 15 11.1046 15 10C15 8.89543 15.8954 8 17 8C18.1046 8 19 8.89543 19 10C19 11.1046 18.1046 12 17 12Z" stroke="currentColor" stroke-width="2"/>
                    <path d="M7 8C5.89543 8 5 7.10457 5 6C5 4.89543 5.89543 4 7 4C8.10457 4 9 4.89543 9 6C9 7.10457 8.10457 8 7 8Z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Màu giao diện
                </label>
                <div style="display:flex; gap:10px; margin-top:8px;">
                  <div style="flex:1;">
                    <label style="font-size:11px; opacity:0.8;">Màu chính</label>
                    <input type="color" id="primary-color-picker" class="settings-input" value="#667eea" style="height:40px; padding:2px;">
                  </div>
                  <div style="flex:1;">
                    <label style="font-size:11px; opacity:0.8;">Màu phụ</label>
                    <input type="color" id="secondary-color-picker" class="settings-input" value="#764ba2" style="height:40px; padding:2px;">
                  </div>
                </div>
                <button id="save-colors-btn" class="settings-button">Áp dụng màu</button>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M19 11H5M19 11C20.1046 11 21 11.8954 21 13V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V13C3 11.8954 3.89543 11 5 11M19 11V9C19 7.89543 18.1046 7 17 7M5 11V9C5 7.89543 5.89543 7 7 7M7 7V5C7 3.89543 7.89543 3 9 3H15C16.1046 3 17 3.89543 17 5V7M7 7H17" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Tùy chỉnh nâng cao
                </label>
                <div style="font-size:11px; opacity:0.7; margin-bottom:8px;">Điều chỉnh các thông số chuyên sâu</div>
                <button id="advanced-settings-btn" class="settings-button">Mở cài đặt nâng cao</button>
              </div>
            </div>
          </div>

          <!-- MONEY MANAGEMENT -->
          <div class="settings-category">
            <div class="category-header collapsed" data-category="money">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2V22M17 5H9.5C8.57174 5 7.6815 5.36875 7.02513 6.02513C6.36875 6.6815 6 7.57174 6 8.5C6 9.42826 6.36875 10.3185 7.02513 10.9749C7.6815 11.6313 8.57174 12 9.5 12H14.5C15.4283 12 16.3185 12.3687 16.9749 13.0251C17.6313 13.6815 18 14.5717 18 15.5C18 16.4283 17.6313 17.3185 16.9749 17.9749C16.3185 18.6313 15.4283 19 14.5 19H6" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>QUẢN LÝ VỐN</span>
              <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9L12 15L18 9"/>
              </svg>
            </div>
            <div class="category-content collapsed" data-category-content="money">
              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M12 2V22M17 5H9.5C8.57174 5 7.6815 5.36875 7.02513 6.02513C6.36875 6.6815 6 7.57174 6 8.5C6 9.42826 6.36875 10.3185 7.02513 10.9749C7.6815 11.6313 8.57174 12 9.5 12H14.5C15.4283 12 16.3185 12.3687 16.9749 13.0251C17.6313 13.6815 18 14.5717 18 15.5C18 16.4283 17.6313 17.3185 16.9749 17.9749C16.3185 18.6313 15.4283 19 14.5 19H6" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Chống tham
                  </span>
                  <div class="toggle-switch" id="toggle-anti-greed">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div id="capital-input-container" style="display:none; margin-top:8px;">
                  <input type="number" id="capital-input" class="settings-input" placeholder="Nhập số vốn (VNĐ)" min="1000">
                  <button id="save-capital-btn" class="settings-button">Lưu vốn</button>
                </div>
                <div id="bet-info" class="settings-info" style="display:none;">
                  <div><strong>Vốn hiện tại:</strong> <span id="current-capital">0</span>đ</div>
                  <div><strong>Số tiền cược:</strong> <span id="bet-amount">0</span>đ</div>
                  <div><strong>% vốn:</strong> <span id="bet-percent">0</span>%</div>
                </div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
                    <circle cx="12" cy="12" r="6" stroke="currentColor" stroke-width="2"/>
                    <circle cx="12" cy="12" r="2" fill="currentColor"/>
                  </svg>
                  Mục tiêu lợi nhuận
                </label>
                <input type="number" id="profit-target-input" class="settings-input" placeholder="Nhập mục tiêu (VNĐ)" min="0">
                <button id="save-profit-target-btn" class="settings-button">Đặt mục tiêu</button>
                <div id="profit-tracker" class="profit-tracker" style="display:none;">
                  <div><strong>Lợi nhuận:</strong> <span id="current-profit-display">0đ</span></div>
                  <div><strong>Mục tiêu:</strong> <span id="profit-target-display">0đ</span></div>
                  <div><strong>Tiến độ:</strong> <span id="profit-progress">0%</span></div>
                </div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Giới hạn stop loss
                </label>
                <input type="number" id="stop-loss-input" class="settings-input" placeholder="Nhập giới hạn thua (VNĐ)" min="0">
                <button id="save-stop-loss-btn" class="settings-button">Đặt giới hạn</button>
                <div id="stop-loss-info" class="settings-info" style="display:none;">
                  <div><strong>Giới hạn:</strong> <span id="stop-loss-limit">0đ</span></div>
                  <div><strong>Lỗ hiện tại:</strong> <span id="current-loss">0đ</span></div>
                </div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Chiến lược cược
                </label>
                <select id="bet-strategy-select" class="settings-input">
                  <option value="conservative">Bảo thủ (5-10% vốn)</option>
                  <option value="moderate" selected>Trung bình (10-20% vốn)</option>
                  <option value="aggressive">Mạo hiểm (20-35% vốn)</option>
                </select>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Chiến lược cược dựa trên % vốn</div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M9 7H6C4.89543 7 4 7.89543 4 9V18C4 19.1046 4.89543 20 6 20H15C16.1046 20 17 19.1046 17 18V15M9 7L17 15M9 7V15H17" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Tính toán lãi/lỗ tự động
                </label>
                <div class="toggle-container" style="margin-bottom:8px;">
                  <span>Bật tính toán tự động</span>
                  <div class="toggle-switch" id="toggle-auto-calc">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div id="profit-loss-calc" class="settings-info">
                  <div><strong>Tổng cược:</strong> <span id="total-bet-amount">0đ</span></div>
                  <div><strong>Lãi/Lỗ:</strong> <span id="profit-loss-amount">0đ</span></div>
                  <div><strong>ROI:</strong> <span id="roi-percentage">0%</span></div>
                </div>
                <button id="reset-calc-btn" class="settings-button" style="margin-top:8px;">Reset tính toán</button>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M12 8V12L15 15M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Thống kê theo thời gian
                </label>
                <select id="stats-timeframe" class="settings-input" style="margin-bottom:8px;">
                  <option value="today">Hôm nay</option>
                  <option value="week">Tuần này</option>
                  <option value="month">Tháng này</option>
                  <option value="all">Tất cả</option>
                </select>
                <button id="view-timeframe-stats-btn" class="settings-button">Xem thống kê</button>
                <div id="timeframe-stats" class="settings-info" style="display:none; margin-top:8px;">
                  <div><strong>Phiên chơi:</strong> <span id="timeframe-sessions">0</span></div>
                  <div><strong>Thắng/Thua:</strong> <span id="timeframe-winloss">0/0</span></div>
                  <div><strong>Tỷ lệ thắng:</strong> <span id="timeframe-winrate">0%</span></div>
                </div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Lịch sử giao dịch
                </label>
                <button id="view-transaction-history-btn" class="settings-button">Xem lịch sử chi tiết</button>
                <button id="export-transactions-btn" class="settings-button">Xuất Excel/CSV</button>
              </div>
            </div>
          </div>

          <!-- ANALYSIS & INSIGHTS -->
          <div class="settings-category">
            <div class="category-header collapsed" data-category="analysis">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 3v18h18M7 16l4-4 4 4 6-6"/>
              </svg>
              <span>PHÂN TÍCH & THỐNG KÊ</span>
              <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9L12 15L18 9"/>
              </svg>
            </div>
            <div class="category-content collapsed" data-category-content="analysis">
              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <rect x="3" y="3" width="8" height="8" rx="2" stroke="currentColor" stroke-width="2"/>
                      <rect x="13" y="3" width="8" height="8" rx="2" stroke="currentColor" stroke-width="2"/>
                      <rect x="3" y="13" width="8" height="8" rx="2" stroke="currentColor" stroke-width="2"/>
                      <rect x="13" y="13" width="8" height="8" rx="2" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Phân tích chuỗi tự động
                  </span>
                  <div class="toggle-switch" id="toggle-pattern">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle;">
                    <path d="M9 3V21M15 9V21M3 12H21M3 21H21M3 3H21" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Thống kê hiện tại
                </div>
                <div id="stats-container" class="settings-info">
                  <div><strong>Tỉ lệ thắng:</strong> <span id="win-rate">0%</span></div>
                  <div><strong>Chuỗi thắng:</strong> <span id="win-streak">0</span></div>
                  <div><strong>Chuỗi thua:</strong> <span id="loss-streak">0</span></div>
                  <div><strong>Tổng phiên:</strong> <span id="total-sessions">0</span></div>
                  <div><strong>Độ tin cậy TB:</strong> <span id="avg-confidence">0%</span></div>
                </div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Ngưỡng độ tin cậy tối thiểu
                </label>
                <input type="number" id="min-confidence-input" class="settings-input" placeholder="VD: 65 (đơn vị %)" min="50" max="100" value="60">
                <button id="save-min-confidence-btn" class="settings-button">Lưu ngưỡng</button>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Chỉ cảnh báo khi độ tin cậy >= ngưỡng này</div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M13 10V3L4 14h7v7l9-11h-7z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Phân tích xu hướng thời gian thực
                </label>
                <button id="analyze-trends-btn" class="settings-button">Phân tích ngay</button>
                <div id="trend-analysis-result" class="settings-info" style="display:none; margin-top:8px;">
                  <div id="trend-analysis-content"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- WINDOWS & FEATURES -->
          <div class="settings-category">
            <div class="category-header collapsed" data-category="windows">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/>
              </svg>
              <span>CỬA SỔ & TÍNH NĂNG</span>
              <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9L12 15L18 9"/>
              </svg>
            </div>
            <div class="category-content collapsed" data-category-content="windows">

              <!-- Pattern & Hotstreak Alerts -->
              <div class="settings-section" id="pattern-section" style="display:none; padding:0;">
                <div class="pattern-alert">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                    <path d="M12 9V13M12 17H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  <span id="pattern-text">Phát hiện pattern!</span>
                </div>
              </div>

              <div class="settings-section" id="hotstreak-section" style="display:none; padding:0;">
                <div class="hotstreak-indicator">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                    <path d="M12 2C12 2 5 8.5 5 13.5C5 17.0899 7.91015 20 11.5 20C12.5 20 13.5 19.7 14.5 19.2C16 18.5 17 17.5 17.5 16C18.5 13.5 19 10.5 19 8.5C19 6.5 17.5 4 16 2.5C15.5 4.5 14 6 12 6C12 6 12 4 12 2Z" fill="currentColor"/>
                  </svg>
                  <span id="hotstreak-text">HOTSTREAK!</span>
                </div>
              </div>

              <!-- Window Toggles -->
              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M9 18V5l12-2v13M9 18c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3zm12-2c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3z" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Bật nhạc
                  </span>
                  <div class="toggle-switch" id="toggle-music-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M9 3V21M15 9V21M3 12H21M3 21H21M3 3H21" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Thống kê
                  </span>
                  <div class="toggle-switch" id="toggle-statistics-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z" stroke="currentColor" stroke-width="2"/>
                      <path d="M9 22V12H15V22" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Lịch sử dự đoán
                  </span>
                  <div class="toggle-switch" id="toggle-history-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M3 3v18h18M7 16l4-4 4 4 6-6" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Xu hướng
                  </span>
                  <div class="toggle-switch" id="toggle-trends-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M10.29 3.86L1.82 18C1.64537 18.3024 1.55296 18.6453 1.55199 18.9945C1.55101 19.3437 1.6415 19.6871 1.81445 19.9905C1.98741 20.2939 2.23672 20.5467 2.53771 20.7239C2.83869 20.9011 3.18104 20.9962 3.53 21H20.47C20.819 20.9962 21.1613 20.9011 21.4623 20.7239C21.7633 20.5467 22.0126 20.2939 22.1856 19.9905C22.3585 19.6871 22.449 19.3437 22.448 18.9945C22.447 18.6453 22.3546 18.3024 22.18 18L13.71 3.86C13.5317 3.56611 13.2807 3.32312 12.9812 3.15448C12.6817 2.98585 12.3437 2.89725 12 2.89725C11.6563 2.89725 11.3183 2.98585 11.0188 3.15448C10.7193 3.32312 10.4683 3.56611 10.29 3.86Z" stroke="currentColor" stroke-width="2"/>
                      <path d="M12 9V13M12 17H12.01" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Cảnh báo
                  </span>
                  <div class="toggle-switch" id="toggle-alerts-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <!-- NEW: Professional Windows -->
              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Phân tích hiệu suất
                  </span>
                  <div class="toggle-switch" id="toggle-performance-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M12 2C12 2 5 8.5 5 13.5C5 17.0899 7.91015 20 11.5 20C12.5 20 13.5 19.7 14.5 19.2C16 18.5 17 17.5 17.5 16C18.5 13.5 19 10.5 19 8.5C19 6.5 17.5 4 16 2.5" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Qu\u1ea3n l\u00fd r\u1ee7i ro
                  </span>
                  <div class="toggle-switch" id="toggle-risk-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2"/>
                      <path d="M14 2V8H20M16 13H8M16 17H8M10 9H8" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Báo cáo phi\u00ean
                  </span>
                  <div class="toggle-switch" id="toggle-session-window">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- AI & AUTOMATION -->
          <div class="settings-category">
            <div class="category-header collapsed" data-category="automation">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
              </svg>
              <span>TỰ ĐỘNG HÓA & AI</span>
              <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9L12 15L18 9"/>
              </svg>
            </div>
            <div class="category-content collapsed" data-category-content="automation">

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Chế độ AI tự động
                  </span>
                  <div class="toggle-switch" id="toggle-ai-mode">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">AI tự động phân tích và đưa ra quyết định tốt nhất</div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M8 16H6C4.89543 16 4 15.1046 4 14V6C4 4.89543 4.89543 4 6 4H14C15.1046 4 16 4.89543 16 6V8M10 20H18C19.1046 20 20 19.1046 20 18V10C20 8.89543 19.1046 8 18 8H10C8.89543 8 8 8.89543 8 10V18C8 19.1046 8.89543 20 10 20Z" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Auto-copy dự đoán
                  </span>
                  <div class="toggle-switch" id="toggle-auto-copy">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Tự động copy dự đoán vào clipboard khi có phiên mới</div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M15 17H20L18.5951 15.5951C18.2141 15.2141 18 14.6973 18 14.1585V11C18 8.38757 16.3304 6.16509 14 5.34142V5C14 3.89543 13.1046 3 12 3C10.8954 3 10 3.89543 10 5V5.34142C7.66962 6.16509 6 8.38757 6 11V14.1585C6 14.6973 5.78595 15.2141 5.40493 15.5951L4 17H9M15 17V18C15 19.6569 13.6569 21 12 21C10.3431 21 9 19.6569 9 18V17M15 17H9" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Cảnh báo âm thanh nâng cao
                  </span>
                  <div class="toggle-switch" id="toggle-advanced-sound">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Âm thanh khác nhau cho Tài/Xỉu và độ tin cậy</div>
              </div>

              <div class="settings-section">
                <div class="toggle-container">
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                      <path d="M12 8V12L15 15M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Học từ thất bại
                  </span>
                  <div class="toggle-switch" id="toggle-learn-failures">
                    <div class="toggle-slider"></div>
                  </div>
                </div>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Tự động điều chỉnh chiến lược dựa trên lịch sử thất bại</div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M3 3h18v18H3V3z" stroke="currentColor" stroke-width="2"/>
                    <path d="M3 9h18M9 3v18" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Bookmark phiên quan trọng
                </label>
                <button id="bookmark-session-btn" class="settings-button">Bookmark phiên hiện tại</button>
                <div id="bookmarks-list" class="settings-info" style="display:none; margin-top:8px; max-height:150px; overflow-y:auto;">
                  <div style="font-size:11px; font-weight:bold; margin-bottom:5px;">Phiên đã lưu:</div>
                  <div id="bookmarks-content"></div>
                </div>
              </div>

              <div class="settings-section">
                <label style="font-weight:bold; display:block; margin-bottom:8px;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align:middle; margin-right:6px;">
                    <path d="M12 6V12L16 14M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Tự động ẩn widget
                </label>
                <input type="number" id="auto-hide-delay" class="settings-input" placeholder="Thời gian ẩn (giây), 0 = tắt" min="0" max="300" value="0">
                <button id="save-auto-hide-btn" class="settings-button">Lưu cài đặt ẩn</button>
                <div style="font-size:11px; opacity:0.7; margin-top:5px;">Widget tự động ẩn sau thời gian không hoạt động</div>
              </div>
            </div>
          </div>

          <!-- ACTIONS -->
          <div class="settings-category">
            <div class="category-header collapsed" data-category="actions">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
              <span>HÀNH ĐỘNG</span>
              <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9L12 15L18 9"/>
              </svg>
            </div>
            <div class="category-content collapsed" data-category-content="actions">

              <div class="settings-section">
                <div class="settings-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle;">
                    <path d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Tùy chỉnh giao diện
                </div>

                <label style="font-weight:bold; display:block; margin:12px 0 8px 0;">Màu sắc chính</label>
                <input type="color" id="primary-color-input" class="settings-input" value="#667eea" style="height:44px; cursor:pointer;">

                <label style="font-weight:bold; display:block; margin:12px 0 8px 0;">Màu sắc phụ</label>
                <input type="color" id="secondary-color-input" class="settings-input" value="#764ba2" style="height:44px; cursor:pointer;">

                <label style="font-weight:bold; display:block; margin:12px 0 8px 0;">Kích thước GIF/Khung</label>
                <input type="range" id="gif-size-input" class="settings-input" min="80" max="200" value="120" style="margin-bottom:5px;">
                <div style="text-align:center; font-size:12px; opacity:0.8; margin-bottom:8px;">
                  <span id="gif-size-display">120</span>px
                </div>

                <button id="apply-theme-btn" class="settings-button">Áp dụng giao diện</button>
                <button id="reset-theme-btn" class="settings-button">Reset mặc định</button>
              </div>

              <div class="settings-section">
                <button id="export-stats-btn" class="settings-button">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                    <path d="M21 15V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V15M17 10L12 15M12 15L7 10M12 15V3" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Xuất báo cáo
                </button>
                <button id="reset-settings-btn" class="settings-button">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                    <path d="M4 4V9H4.58152M19.9381 11C19.446 7.05369 16.0796 4 12 4C8.64262 4 5.76829 6.06817 4.58152 9M4.58152 9H9M20 20V15H19.4185M19.4185 15C18.2317 17.9318 15.3574 20 12 20C7.92038 20 4.55399 16.9463 4.06189 13M19.4185 15H15" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Reset cài đặt
                </button>
                <button id="change-key-btn" class="settings-button">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 6px;">
                    <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10M5 10H19C20.1046 10 21 10.8954 21 12V20C21 21.1046 20.1046 22 19 22H5C3.89543 22 3 21.1046 3 20V12C3 10.8954 3.89543 10 5 10Z" stroke="currentColor" stroke-width="2"/>
                  </svg>
                  Đổi Key
                </button>
              </div>
            </div>
          </div>
        </div>
    </div>
  `;

  // HTML cho các cửa sổ kéo thả mới
  const musicPlayerHTML = `
    <div id="music-player-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="music-player-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 18V5l12-2v13M9 18c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3zm12-2c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3z"/>
          </svg>
          Trình phát nhạc
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="music-player-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn pin-btn" title="Ghim" data-window-id="music-player-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5m-7-5h14l-1-9H6l-1 9z"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="music-player-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div class="music-player-container">
          <div class="music-selector">
            <label for="music-track-select">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align: middle; margin-right: 6px;">
                <path d="M9 18V5l12-2v13M9 18c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3zm12-2c0 1.657-1.343 3-3 3s-3-1.343-3-3 1.343-3 3-3 3 1.343 3 3z"/>
              </svg>
              Chọn bài hát:
            </label>
            <select id="music-track-select"></select>
          </div>
          <div class="now-playing" id="now-playing-display">Chưa phát bài nào</div>
          <div class="progress-container">
            <div class="progress-bar" id="music-progress-bar">
              <div class="progress-fill" id="music-progress-fill" style="width: 0%"></div>
            </div>
            <div class="progress-time">
              <span id="current-time">0:00</span>
              <span id="total-time">0:00</span>
            </div>
          </div>
          <div class="music-controls">
            <button class="music-control-btn" id="music-prev-btn" title="Bài trước">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
            </button>
            <button class="music-control-btn play" id="music-play-btn" title="Phát/Tạm dừng">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" id="play-icon"><path d="M8 5v14l11-7z"/></svg>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" id="pause-icon" style="display:none;"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>
            </button>
            <button class="music-control-btn" id="music-next-btn" title="Bài tiếp">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M16 18h2V6h-2zM6 18l8.5-6L6 6z"/></svg>
            </button>
          </div>
          <div class="volume-control">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>
            <input type="range" id="music-volume" min="0" max="100" value="50">
            <span class="volume-display" id="volume-display">50%</span>
          </div>
        </div>
      </div>
    </div>
  `;

  const statisticsHTML = `
    <div id="statistics-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="statistics-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 20V10M6 20V4M18 20v-7"/>
          </svg>
          Thống kê
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="statistics-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn pin-btn" title="Ghim" data-window-id="statistics-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5m-7-5h14l-1-9H6l-1 9z"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="statistics-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div id="stats-content-display" class="settings-info">
          <div><strong>Tỉ lệ thắng:</strong> <span id="stats-win-rate">0%</span></div>
          <div><strong>Chuỗi thắng:</strong> <span id="stats-win-streak">0</span></div>
          <div><strong>Chuỗi thua:</strong> <span id="stats-loss-streak">0</span></div>
          <div><strong>Tổng phiên:</strong> <span id="stats-total-sessions">0</span></div>
          <div><strong>Trung bình tỷ lệ:</strong> <span id="stats-avg-confidence">0%</span></div>
        </div>
      </div>
    </div>
  `;

  const historyHTML = `
    <div id="history-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="history-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
          </svg>
          Lịch sử dự đoán
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="history-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn pin-btn" title="Ghim" data-window-id="history-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5m-7-5h14l-1-9H6l-1 9z"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="history-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div style="margin-bottom: 10px;">
          <input type="date" id="history-date-filter" class="settings-input" placeholder="Lọc theo ngày" style="width: 100%;">
        </div>
        <div id="history-list-display" style="max-height: 400px; overflow-y: auto;">
          <div style="text-align:center; opacity:0.6; padding:10px;">Đang tải...</div>
        </div>
      </div>
    </div>
  `;

  const trendsHTML = `
    <div id="trends-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="trends-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 3v18h18M7 16l4-4 4 4 6-6"/>
          </svg>
          Biểu đồ xu hướng
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="trends-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn pin-btn" title="Ghim" data-window-id="trends-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5m-7-5h14l-1-9H6l-1 9z"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="trends-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div style="margin-bottom: 10px; font-size: 12px; opacity: 0.8;">Nguồn: API Lịch sử Dự đoán</div>
        <div class="trend-chart" id="trend-chart-display">
          <!-- Dynamic bars will be added here -->
        </div>
        <div style="display: flex; justify-content: space-around; font-size:11px; margin-top:12px;">
          <span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style="vertical-align: middle;">
              <circle cx="12" cy="12" r="10" fill="#2196F3"/>
            </svg>
            Tài: <span id="trend-tai-percent">0%</span>
          </span>
          <span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style="vertical-align: middle;">
              <circle cx="12" cy="12" r="10" fill="#F44336"/>
            </svg>
            Xỉu: <span id="trend-xiu-percent">0%</span>
          </span>
        </div>
      </div>
    </div>
  `;

  const alertsHTML = `
    <div id="alerts-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="alerts-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4m0 4h.01"/>
          </svg>
          Cảnh báo phiên
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="alerts-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn pin-btn" title="Ghim" data-window-id="alerts-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5m-7-5h14l-1-9H6l-1 9z"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="alerts-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div id="alerts-content-display" class="settings-info">
          <div style="text-align: center; padding: 20px;">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-bottom: 10px;">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4m0 4h.01"/>
            </svg>
            <div id="alert-message-display" style="font-size: 14px; line-height: 1.6;">Chưa có cảnh báo</div>
          </div>
        </div>
      </div>
    </div>
  `;

  // NEW: Performance Analytics Window
  const performanceHTML = `
    <div id="performance-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="performance-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z"/>
          </svg>
          Phân tích hiệu suất
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="performance-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="performance-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div id="performance-content" class="settings-info">
          <div><strong>Độ chính xác:</strong> <span id="perf-accuracy">0%</span></div>
          <div><strong>Tổng dự đoán:</strong> <span id="perf-total">0</span></div>
          <div><strong>Thành công:</strong> <span id="perf-success">0</span></div>
          <div><strong>Thất bại:</strong> <span id="perf-fail">0</span></div>
          <div class="accuracy-bar" style="margin-top:10px;"><div class="accuracy-fill" id="perf-bar" style="width:0%">0%</div></div>
        </div>
      </div>
    </div>
  `;

  // NEW: Risk Management Window
  const riskHTML = `
    <div id="risk-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="risk-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2C12 2 5 8.5 5 13.5C5 17.0899 7.91015 20 11.5 20C12.5 20 13.5 19.7 14.5 19.2C16 18.5 17 17.5 17.5 16C18.5 13.5 19 10.5 19 8.5C19 6.5 17.5 4 16 2.5"/>
          </svg>
          Qu\u1ea3n l\u00fd r\u1ee7i ro
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="risk-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="risk-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div id="risk-content" class="settings-info">
          <div><strong>Mức rủi ro:</strong> <span id="risk-level" style="color:#4CAF50">Thấp</span></div>
          <div><strong>Chuỗi thua liên tiếp:</strong> <span id="risk-loss-streak">0</span></div>
          <div><strong>Đề xuất:</strong> <span id="risk-suggestion">Tiếp tục giao dịch an toàn</span></div>
        </div>
      </div>
    </div>
  `;

  // NEW: Session Report Window
  const sessionHTML = `
    <div id="session-window" class="draggable-window">
      <div class="window-title-bar" data-window-id="session-window">
        <div class="window-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z"/>
            <path d="M14 2V8H20M16 13H8M16 17H8M10 9H8"/>
          </svg>
          Báo cáo phiên
        </div>
        <div class="window-controls">
          <button class="window-btn minimize-btn" title="Thu nhỏ" data-window-id="session-window">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
          </button>
          <button class="window-btn close-btn" title="Đóng" data-window-id="session-window">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="window-content">
        <div id="session-content" class="settings-info">
          <div><strong>Thời gian:</strong> <span id="session-time">0 phút</span></div>
          <div><strong>Lợi nhuận:</strong> <span id="session-profit" style="color:#4CAF50">+0đ</span></div>
          <div><strong>Giao dịch:</strong> <span id="session-trades">0</span></div>
          <div><strong>Tỉ lệ thắng:</strong> <span id="session-winrate">0%</span></div>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', keyAuthModalHTML);
  document.body.insertAdjacentHTML('beforeend', containerHTML);
  document.body.insertAdjacentHTML('beforeend', musicPlayerHTML);
  document.body.insertAdjacentHTML('beforeend', statisticsHTML);
  document.body.insertAdjacentHTML('beforeend', historyHTML);
  document.body.insertAdjacentHTML('beforeend', trendsHTML);
  document.body.insertAdjacentHTML('beforeend', alertsHTML);
  document.body.insertAdjacentHTML('beforeend', performanceHTML);
  document.body.insertAdjacentHTML('beforeend', riskHTML);
  document.body.insertAdjacentHTML('beforeend', sessionHTML);

  // Lấy phần tử modal
  const keyAuthModal = document.getElementById('key-auth-modal');
  const keyInput = document.getElementById('key-input');
  const keySubmitBtn = document.getElementById('key-submit-btn');
  const keyPasteBtn = document.getElementById('key-paste-btn');
  const keySupportBtn = document.getElementById('key-support-btn');
  const keyErrorMsg = document.getElementById('key-error-msg');
  const keyInfoDisplay = document.getElementById('key-info-display');
  const keyStatusDisplay = document.getElementById('key-status-display');
  const keyTimeDisplay = document.getElementById('key-time-display');
  const keyIpDisplay = document.getElementById('key-ip-display');
  const keyDevicesDisplay = document.getElementById('key-devices-display');

  // Lấy phần tử widget
  const widgetWrapper = document.getElementById('advanced-moving-widget-wrapper');
  const widgetGif = document.getElementById('widget-speaker-gif');
  const infoBubble = document.getElementById('widget-info-bubble');
  const btnRotate = document.getElementById('btn-rotate');
  const btnSettings = document.getElementById('btn-settings');
  const phienEl = document.getElementById('data-phien');
  const duDoanEl = document.getElementById('data-du-doan');
  const tiLeEl = document.getElementById('data-ti-le');
  const predictionRow = document.getElementById('prediction-row');
  const confidenceRow = document.getElementById('confidence-row');

  // Settings elements
  const settingsDropdown = document.getElementById('settings-dropdown');
  const toggleReverse = document.getElementById('toggle-reverse');
  const toggleAntiGreed = document.getElementById('toggle-anti-greed');
  const toggleSound = document.getElementById('toggle-sound');
  const toggleNotification = document.getElementById('toggle-notification');
  const capitalInputContainer = document.getElementById('capital-input-container');
  const capitalInput = document.getElementById('capital-input');
  const saveCapitalBtn = document.getElementById('save-capital-btn');
  const betInfo = document.getElementById('bet-info');
  const currentCapitalEl = document.getElementById('current-capital');
  const betAmountEl = document.getElementById('bet-amount');
  const betPercentEl = document.getElementById('bet-percent');
  const betAmountDisplay = document.getElementById('bet-amount-display');
  const winRateEl = document.getElementById('win-rate');
  const winStreakEl = document.getElementById('win-streak');
  const lossStreakEl = document.getElementById('loss-streak');
  const refreshIntervalInput = document.getElementById('refresh-interval');
  const saveIntervalBtn = document.getElementById('save-interval-btn');
  const resetSettingsBtn = document.getElementById('reset-settings-btn');
  const changeKeyBtn = document.getElementById('change-key-btn');

  // Hàm hiển thị lỗi
  function showError(message) {
    keyErrorMsg.textContent = message;
    keyErrorMsg.classList.add('show');
    setTimeout(() => {
      keyErrorMsg.classList.remove('show');
    }, 5000);
  }

  // Hàm hiển thị thông tin key
  function showKeyInfo(valid, info = null) {
    if (valid && info) {
      const isAdminKey = userKey === 'Zyah';

      keyStatusDisplay.innerHTML = 'Key hợp lệ <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align: middle; margin-left: 4px;"><path d="M20 6L9 17L4 12"/></svg>';

      if (isAdminKey) {
        keyTimeDisplay.textContent = 'Chào mừng Admin!';
        keyIpDisplay.style.display = 'none';
        keyTimeDisplay.parentElement.style.display = 'block';
        keyIpDisplay.parentElement.style.display = 'none';
      } else {
        keyTimeDisplay.textContent = info.time_remaining || 'Không giới hạn';
        keyIpDisplay.textContent = info.client_ip || 'N/A';
        keyIpDisplay.style.display = 'inline';
        keyTimeDisplay.parentElement.style.display = 'block';
        keyIpDisplay.parentElement.style.display = 'block';
      }

      if (info.max_devices) {
        keyDevicesDisplay.textContent = `${info.device_count || 0}/${info.max_devices}`;
      } else {
        keyDevicesDisplay.textContent = 'Không giới hạn';
      }

      keyInfoDisplay.classList.add('show');
    } else {
      keyInfoDisplay.classList.remove('show');
    }
  }

  // Hàm xác thực key qua API
  async function validateKey(key) {
    // Special admin key bypass
    if (key === 'Zyah') {
      return {
        ok: true,
        valid: true,
        info: {
          time_remaining: 'Vĩnh viễn',
          client_ip: 'Admin',
          max_devices: null,
          device_count: 0
        }
      };
    }

    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'POST',
        url: keyValidationUrl,
        headers: {
          'Content-Type': 'application/json'
        },
        data: JSON.stringify({ key: key }),
        timeout: 15000,
        onload: function(response) {
          try {
            const data = JSON.parse(response.responseText);
            resolve(data);
          } catch (e) {
            reject(new Error('Lỗi phân tích dữ liệu từ server'));
          }
        },
        onerror: function() {
          reject(new Error('Không thể kết nối đến server API'));
        },
        ontimeout: function() {
          reject(new Error('Kết nối đến server API quá thời gian chờ'));
        }
      });
    });
  }

  // Xử lý submit key
  async function handleKeySubmit() {
    const key = keyInput.value.trim();

    if (!key) {
      showError('Vui lòng nhập API key');
      return;
    }

    keySubmitBtn.disabled = true;
    keySubmitBtn.textContent = 'Đang xác thực...';

    try {
      const result = await validateKey(key);

      if (result.ok && result.valid) {
        GM_setValue('user_api_key', key);
        GM_setValue('key_info', result.info);

        showKeyInfo(true, result.info);

        setTimeout(() => {
          keyAuthModal.classList.add('hidden');
          widgetWrapper.classList.remove('hidden');
          initializeWidget();
        }, 2000);
      } else {
        let errorMessage = 'Key không hợp lệ';
        if (result.reason === 'not_found') {
          errorMessage = 'Key không tồn tại';
        } else if (result.reason === 'revoked') {
          errorMessage = 'Key đã bị khóa';
        } else if (result.reason === 'expired') {
          errorMessage = 'Key đã hết hạn';
        } else if (result.reason === 'exhausted') {
          errorMessage = 'Key đã hết lượt sử dụng';
        } else if (result.reason === 'device_limit_exceeded') {
          errorMessage = 'Đã vượt quá giới hạn thiết bị';
        }
        showError(errorMessage);
      }
    } catch (error) {
      showError(error.message || 'Có lỗi xảy ra khi xác thực key');
    } finally {
      keySubmitBtn.disabled = false;
      keySubmitBtn.textContent = 'Xác nhận';
    }
  }

  // Xử lý nút dán key
  keyPasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      keyInput.value = text.trim();
      keyPasteBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 4px;"><path d="M20 6L9 17L4 12" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> Đã dán';
      keyPasteBtn.style.backgroundColor = '#4CAF50';
      setTimeout(() => {
        keyPasteBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle; margin-right: 4px;"><path d="M9 5H7C5.89543 5 5 5.89543 5 7V19C5 20.1046 5.89543 21 7 21H17C18.1046 21 19 20.1046 19 19V7C19 5.89543 18.1046 5 17 5H15M9 5C9 6.10457 9.89543 7 11 7H13C14.1046 7 15 6.10457 15 5M9 5C9 3.89543 9.89543 3 11 3H13C14.1046 3 15 3.89543 15 5" stroke="white" stroke-width="2" stroke-linecap="round"/></svg> Dán';
        keyPasteBtn.style.backgroundColor = '#FF9800';
      }, 1500);
    } catch (err) {
      showError('Không thể đọc clipboard. Vui lòng dán thủ công (Ctrl+V)');
      console.error('Clipboard error:', err);
    }
  });

  // Xử lý nút hỗ trợ
  keySupportBtn.addEventListener('click', () => {
    window.open('https://t.me/mryanhdz', '_blank');
  });

  // Xử lý submit key
  keySubmitBtn.addEventListener('click', handleKeySubmit);
  keyInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleKeySubmit();
    }
  });

  // Kiểm tra key đã lưu
  async function checkSavedKey() {
    if (userKey) {
      keyInput.value = userKey;
      keySubmitBtn.textContent = 'Đang kiểm tra...';
      keySubmitBtn.disabled = true;

      try {
        const result = await validateKey(userKey);

        if (result.ok && result.valid) {
          showKeyInfo(true, result.info);
          setTimeout(() => {
            keyAuthModal.classList.add('hidden');
            widgetWrapper.classList.remove('hidden');
            initializeWidget();
          }, 1500);
        } else {
          showError('Key đã lưu không còn hợp lệ. Vui lòng nhập key mới.');
          GM_setValue('user_api_key', '');
          keyInput.value = '';
        }
      } catch (error) {
        showError('Không thể xác thực key đã lưu: ' + error.message);
      } finally {
        keySubmitBtn.disabled = false;
        keySubmitBtn.textContent = 'Xác nhận';
      }
    }
  }

  // Utility functions for bet calculation
  function formatMoney(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount);
  }

  function playNotificationSound() {
    if (!soundEnabled) return;
    try {
      // Create a simple beep sound using Web Audio API
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (err) {
      console.error('Error playing sound:', err);
    }
  }

  function showDesktopNotification(phien, prediction, confidence) {
    if (!notificationEnabled || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    if (lastNotifiedPhien === phien) return; // Don't notify twice for same phien

    lastNotifiedPhien = phien;

    let predictionText = prediction === 'tai' ? 'Tài' : (prediction === 'xiu' ? 'Xỉu' : prediction);
    let icon = 'https://sf-static.upanhlaylink.com/img/image_2025103180528fa4a05df86ee24b468fb33f771a.jpg';

    try {
      const notification = new Notification('Dự đoán mới - Tool TX 789', {
        body: `Phiên #${phien}\nDự đoán: ${predictionText}\nTỉ lệ: ${confidence}%`,
        icon: icon,
        badge: icon,
        tag: 'tx-prediction-' + phien,
        requireInteraction: false,
        silent: false
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      // Auto close after 5 seconds
      setTimeout(() => notification.close(), 5000);
    } catch (err) {
      console.error('Error showing notification:', err);
    }
  }

  function calculateStats(history) {
    if (!history || history.length === 0) {
      return { winRate: 0, currentWinStreak: 0, currentLossStreak: 0 };
    }

    let wins = 0;
    let losses = 0;
    let currentWinStreak = 0;
    let currentLossStreak = 0;

    // Count total wins/losses
    for (const result of history) {
      if (result && result.kq_du_doan === 'dung') {
        wins++;
      } else if (result && result.kq_du_doan === 'sai') {
        losses++;
      }
    }

    // Calculate current streak from most recent results
    if (history.length > 0) {
      const mostRecent = history[0];
      if (!mostRecent || !mostRecent.kq_du_doan) {
        return { winRate: 0, currentWinStreak: 0, currentLossStreak: 0 };
      }

      const isRecentWin = mostRecent.kq_du_doan === 'dung';

      // Count consecutive streak from the beginning
      for (let i = 0; i < history.length; i++) {
        const result = history[i];
        if (!result || !result.kq_du_doan) break;

        const isWin = result.kq_du_doan === 'dung';
        const isLoss = result.kq_du_doan === 'sai';

        if (isRecentWin && isWin) {
          currentWinStreak++;
        } else if (!isRecentWin && isLoss) {
          currentLossStreak++;
        } else {
          break; // Streak broken
        }
      }
    }

    const total = wins + losses;
    const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : 0;

    return { winRate, currentWinStreak, currentLossStreak };
  }

  function updateStats() {
    if (predictionHistory.length > 0) {
      const stats = calculateStats(predictionHistory.slice(0, 20));
      winRateEl.textContent = stats.winRate + '%';
      winStreakEl.textContent = stats.currentWinStreak;
      lossStreakEl.textContent = stats.currentLossStreak;
      updateHistoryDisplay();
      updateTrendChart(predictionHistory);

      // Auto-enable reverse algorithm if losing streak >= 4
      if (stats.currentLossStreak >= 4 && !reverseAlgorithm) {
        reverseAlgorithm = true;
        GM_setValue('reverse_algorithm', true);
        const toggleReverse = document.getElementById('toggle-reverse');
        if (toggleReverse) {
          toggleReverse.classList.add('active');
        }
        console.log('Auto-enabled reverse algorithm after', stats.currentLossStreak, 'consecutive losses');
      }

      // Pattern detection
      if (patternDetection) {
        const pattern = detectPattern(predictionHistory);
        const patternSection = document.getElementById('pattern-section');
        const patternText = document.getElementById('pattern-text');

        if (pattern && patternSection && patternText) {
          const typeText = pattern.type === 'tai' ? 'Tài' : 'Xỉu';
          patternText.textContent = `${pattern.count} ván ${typeText} liên tiếp! Cân nhắc đổi chiều`;
          patternSection.style.display = 'block';
        } else if (patternSection) {
          patternSection.style.display = 'none';
        }

        // Hotstreak detection
        const hotstreak = detectHotstreak(predictionHistory);
        const hotstreakSection = document.getElementById('hotstreak-section');
        const hotstreakText = document.getElementById('hotstreak-text');

        if (hotstreak && hotstreakSection && hotstreakText) {
          if (hotstreak.type === 'win') {
            hotstreakText.textContent = `CHUỖI THẮNG ${hotstreak.count} VÁN! TIẾP TỤC!`;
          } else {
            hotstreakText.textContent = `Thua ${hotstreak.count} ván liên tiếp - Nghỉ ngơi!`;
          }
          hotstreakSection.style.display = 'block';
        } else if (hotstreakSection) {
          hotstreakSection.style.display = 'none';
        }
      }
    }
  }

  function roundToNiceNumber(num) {
    // Làm tròn về số đẹp (5k, 7k, 10k, 15k, 17k, 20k, 27k, 30k, etc.)
    if (num < 5000) return Math.max(1000, Math.floor(num / 1000) * 1000);
    if (num < 10000) return Math.round(num / 1000) * 1000; // 5k, 6k, 7k, 8k, 9k
    if (num < 20000) return Math.round(num / 5000) * 5000; // 10k, 15k
    if (num < 50000) return Math.round(num / 5000) * 5000; // 20k, 25k, 30k...
    if (num < 100000) return Math.round(num / 10000) * 10000; // 50k, 60k, 70k...
    return Math.round(num / 20000) * 20000; // 100k, 120k, 140k...
  }

  async function fetchPredictionHistory() {
    try {
      const response = await fetch(predictionHistoryUrl);
      if (!response.ok) throw new Error('Failed to fetch history');
      const data = await response.json();
      predictionHistory = data || [];
      updateHistoryDisplay();
      return data;
    } catch (err) {
      console.error('Error fetching prediction history:', err);
      return [];
    }
  }

  function updateHistoryDisplay() {
    const historyList = document.getElementById('history-list');
    if (!historyList) return;

    if (!predictionHistory || predictionHistory.length === 0) {
      historyList.innerHTML = '<div style="text-align:center; opacity:0.6; padding:10px;">Chưa có dữ liệu</div>';
      return;
    }

    const recentHistory = predictionHistory.slice(0, 10);
    let html = '';

    for (const item of recentHistory) {
      if (!item) continue;

      const phien = item.phien || 'N/A';
      const prediction = item.du_doan || '';
      const result = item.kq_du_doan || '';

      let predictionText = '';
      let predictionClass = '';

      if (prediction === 'tai') {
        predictionText = 'Tài';
        predictionClass = 'color-tai';
      } else if (prediction === 'xiu') {
        predictionText = 'Xỉu';
        predictionClass = 'color-xiu';
      } else {
        predictionText = prediction;
      }

      let resultIcon = '';
      if (result === 'dung') {
        resultIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" stroke-width="2" style="vertical-align: middle;"><path d="M20 6L9 17L4 12"/></svg>';
      } else if (result === 'sai') {
        resultIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f44336" stroke-width="2" style="vertical-align: middle;"><path d="M18 6L6 18M6 6l12 12"/></svg>';
      } else {
        resultIcon = '<span style="opacity:0.5;">-</span>';
      }

      html += `
        <div class="history-item">
          <span>#${phien}</span>
          <span class="${predictionClass}">${predictionText}</span>
          ${resultIcon}
        </div>
      `;
    }

    historyList.innerHTML = html;
  }

  function detectPattern(history) {
    if (!history || history.length < 3) return null;

    const recent = history.slice(0, 10);

    // Detect 3+ consecutive same predictions
    let consecutiveTai = 0;
    let consecutiveXiu = 0;

    for (const item of recent) {
      if (!item || !item.du_doan) break;

      if (item.du_doan === 'tai') {
        consecutiveTai++;
        consecutiveXiu = 0;
      } else if (item.du_doan === 'xiu') {
        consecutiveXiu++;
        consecutiveTai = 0;
      } else {
        break;
      }
    }

    if (consecutiveTai >= 3) {
      return { type: 'tai', count: consecutiveTai };
    } else if (consecutiveXiu >= 3) {
      return { type: 'xiu', count: consecutiveXiu };
    }

    return null;
  }

  function detectHotstreak(history) {
    if (!history || history.length < hotstreakThreshold) return null;

    const recent = history.slice(0, 10);
    let consecutiveWins = 0;
    let consecutiveLosses = 0;

    for (const item of recent) {
      if (!item || !item.kq_du_doan) break;

      if (item.kq_du_doan === 'dung') {
        consecutiveWins++;
        consecutiveLosses = 0;
      } else if (item.kq_du_doan === 'sai') {
        consecutiveLosses++;
        consecutiveWins = 0;
      } else {
        break;
      }
    }

    if (consecutiveWins >= hotstreakThreshold) {
      return { type: 'win', count: consecutiveWins };
    } else if (consecutiveLosses >= hotstreakThreshold) {
      return { type: 'loss', count: consecutiveLosses };
    }

    return null;
  }

  function updateTrendChart(history) {
    const trendChart = document.getElementById('trend-chart');
    if (!trendChart) return;

    const recent = (history || []).slice(0, 20).reverse();
    let taiCount = 0;
    let xiuCount = 0;

    trendChart.innerHTML = '';

    // Handle empty history
    if (!recent || recent.length === 0) {
      trendChart.innerHTML = '<div style="text-align:center; padding:20px; opacity:0.6;">Chưa có dữ liệu</div>';
      const taiPercentEl = document.getElementById('tai-percent');
      const xiuPercentEl = document.getElementById('xiu-percent');
      if (taiPercentEl) taiPercentEl.textContent = '0%';
      if (xiuPercentEl) xiuPercentEl.textContent = '0%';
      return;
    }

    for (const item of recent) {
      if (!item || !item.du_doan) continue;

      const bar = document.createElement('div');
      bar.className = 'trend-bar';

      if (item.du_doan === 'tai') {
        taiCount++;
        bar.style.height = '100%';
        bar.title = `#${item.phien}: Tài`;
      } else if (item.du_doan === 'xiu') {
        xiuCount++;
        bar.classList.add('xiu');
        bar.style.height = '70%';
        bar.title = `#${item.phien}: Xỉu`;
      }

      trendChart.appendChild(bar);
    }

    const total = taiCount + xiuCount;
    if (total > 0) {
      const taiPercent = ((taiCount / total) * 100).toFixed(1);
      const xiuPercent = ((xiuCount / total) * 100).toFixed(1);

      const taiPercentEl = document.getElementById('tai-percent');
      const xiuPercentEl = document.getElementById('xiu-percent');

      if (taiPercentEl) taiPercentEl.textContent = taiPercent + '%';
      if (xiuPercentEl) xiuPercentEl.textContent = xiuPercent + '%';
    } else {
      const taiPercentEl = document.getElementById('tai-percent');
      const xiuPercentEl = document.getElementById('xiu-percent');
      if (taiPercentEl) taiPercentEl.textContent = '0%';
      if (xiuPercentEl) xiuPercentEl.textContent = '0%';
    }
  }

  function speakPrediction(prediction, confidence) {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;

    const utterance = new SpeechSynthesisUtterance();
    const predictionText = prediction === 'tai' ? 'Tài' : (prediction === 'xiu' ? 'Xỉu' : prediction);
    utterance.text = `Dự đoán: ${predictionText}, Tỉ lệ ${confidence} phần trăm`;
    utterance.lang = 'vi-VN';
    utterance.rate = 1.2;
    utterance.pitch = 1;

    speechSynthesis.speak(utterance);
  }

  function exportReport() {
    const stats = calculateStats(predictionHistory);
    const pattern = detectPattern(predictionHistory);
    const hotstreak = detectHotstreak(predictionHistory);

    const report = {
      timestamp: new Date().toISOString(),
      stats: {
        winRate: stats.winRate + '%',
        currentWinStreak: stats.currentWinStreak,
        currentLossStreak: stats.currentLossStreak,
        totalBets: totalBets,
        currentProfit: currentProfit + 'đ'
      },
      settings: {
        reverseAlgorithm,
        antiGreed,
        capital: userCapital,
        soundEnabled,
        notificationEnabled,
        voiceEnabled,
        darkMode,
        fastMode,
        patternDetection
      },
      pattern: pattern ? `${pattern.count} ${pattern.type} liên tiếp` : 'Không phát hiện',
      hotstreak: hotstreak ? `${hotstreak.count} ${hotstreak.type === 'win' ? 'thắng' : 'thua'} liên tiếp` : 'Không có',
      recentHistory: predictionHistory.slice(0, 20)
    };

    const dataStr = JSON.stringify(report, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tool-tx-report-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }


  function calculateBetAmount(capital, history) {
    if (!capital || capital < 1000) return 0;
    if (!history || !Array.isArray(history)) return Math.min(capital * 0.1, capital);

    const maxBet = capital * 0.65;
    const minBet = 1000;

    // Analyze recent results
    const recent = history.slice(0, 10).filter(r => r && r.kq_du_doan);
    if (recent.length === 0) return Math.min(capital * 0.1, capital);

    let wins = 0;
    let losses = 0;
    let consecutiveWins = 0;
    let consecutiveLosses = 0;

    // Count consecutive wins/losses from the most recent results
    let currentStreak = null;
    let streakCount = 0;

    for (let i = 0; i < recent.length; i++) {
      const result = recent[i];
      const isWin = result.kq_du_doan === 'dung';

      if (isWin) {
        wins++;
      } else {
        losses++;
      }

      // Track consecutive streaks
      if (currentStreak === null) {
        currentStreak = isWin ? 'win' : 'loss';
        streakCount = 1;
      } else if ((currentStreak === 'win' && isWin) || (currentStreak === 'loss' && !isWin)) {
        streakCount++;
      } else {
        break; // Streak broken
      }
    }

    // Set consecutive counts based on current streak
    if (currentStreak === 'win') {
      consecutiveWins = streakCount;
    } else if (currentStreak === 'loss') {
      consecutiveLosses = streakCount;
    }

    // Calculate base percentage
    let basePercent = 0.10; // 10% default

    // Adjust based on win rate
    if (wins > losses) {
      basePercent = 0.15; // Winning streak - increase bet
    } else if (losses > wins * 1.5) {
      basePercent = 0.05; // Losing streak - decrease bet
    }

    // Adjust for consecutive results
    if (consecutiveWins >= 3) {
      basePercent += 0.05; // Add 5% for good streak
    } else if (consecutiveLosses >= 3) {
      basePercent -= 0.03; // Reduce 3% for bad streak
    }

    // Calculate amount
    let betAmount = capital * basePercent;

    // Apply house edge (0.98 multiplier for wins)
    betAmount = Math.floor(betAmount / 0.98);

    // Ensure within limits
    betAmount = Math.max(minBet, Math.min(betAmount, maxBet));

    // Round to nice number
    betAmount = roundToNiceNumber(betAmount);

    return betAmount;
  }

  // ADVANCED AI PREDICTION VALIDATION - Thuật toán tự học từ lịch sử để đưa ra quyết định chính xác
  function validatePredictionWithHistory(prediction, confidence, history) {
    if (!history || history.length < 5) {
      return { shouldAdjust: false, adjustedPrediction: prediction, reason: 'Chưa đủ lịch sử để phân tích' };
    }

    const recent20 = history.slice(0, 20);
    const recent10 = history.slice(0, 10);
    const recent5 = history.slice(0, 5);
    const recent3 = history.slice(0, 3);

    // === PHÂN TÍCH ĐỘ CHÍNH XÁC CỦA API ===
    let apiAccuracy = { total: 0, correct: 0, wrong: 0, accuracy: 0 };
    let consecutiveWrong = 0;
    let wrongPredictions = { tai: 0, xiu: 0 };
    let lastWrongType = null;

    for (const item of recent10) {
      if (!item || !item.kq_du_doan) continue;
      apiAccuracy.total++;

      if (item.kq_du_doan === 'dung') {
        apiAccuracy.correct++;
        consecutiveWrong = 0;
      } else if (item.kq_du_doan === 'sai') {
        apiAccuracy.wrong++;
        consecutiveWrong++;
        lastWrongType = item.du_doan;
        if (item.du_doan === 'tai') wrongPredictions.tai++;
        if (item.du_doan === 'xiu') wrongPredictions.xiu++;
      }
    }

    apiAccuracy.accuracy = apiAccuracy.total > 0 ? (apiAccuracy.correct / apiAccuracy.total) * 100 : 50;

    // === PHÂN TÍCH XU HƯỚNG THẮNG/THUA CỦA TÀI VÀ XỈU ===
    let taiStats = { total: 0, correct: 0, wrong: 0, winRate: 0, recentPattern: [] };
    let xiuStats = { total: 0, correct: 0, wrong: 0, winRate: 0, recentPattern: [] };

    for (const item of recent20) {
      if (!item || !item.du_doan || !item.kq_du_doan) continue;

      const isCorrect = item.kq_du_doan === 'dung';

      if (item.du_doan === 'tai') {
        taiStats.total++;
        if (isCorrect) {
          taiStats.correct++;
          taiStats.recentPattern.push(1);
        } else {
          taiStats.wrong++;
          taiStats.recentPattern.push(0);
        }
      } else if (item.du_doan === 'xiu') {
        xiuStats.total++;
        if (isCorrect) {
          xiuStats.correct++;
          xiuStats.recentPattern.push(1);
        } else {
          xiuStats.wrong++;
          xiuStats.recentPattern.push(0);
        }
      }
    }

    taiStats.winRate = taiStats.total > 0 ? (taiStats.correct / taiStats.total) * 100 : 50;
    xiuStats.winRate = xiuStats.total > 0 ? (xiuStats.correct / xiuStats.total) * 100 : 50;

    // === PHÂN TÍCH PATTERN THEO GIỐNG NHƯ MÁY HỌC ===
    // Kiểm tra pattern lặp lại (VD: thua 2 lần tài liên tiếp thì lần thứ 3 nên đảo)
    const recentTaiPattern = taiStats.recentPattern.slice(0, 3);
    const recentXiuPattern = xiuStats.recentPattern.slice(0, 3);

    // Pattern: Nếu 2-3 lần gần nhất cùng loại đều sai → Lần này đảo ngược
    const taiFailPattern = recentTaiPattern.every(x => x === 0) && recentTaiPattern.length >= 2;
    const xiuFailPattern = recentXiuPattern.every(x => x === 0) && recentXiuPattern.length >= 2;

    // === HỌC TỪ SAI LẦM: Phân tích vì sao thua ===
    let learningInsight = '';

    // Nếu API đang trong giai đoạn SAI nhiều (< 40% accuracy) → Cực kỳ thận trọng
    if (apiAccuracy.accuracy < 40 && apiAccuracy.total >= 5) {
      learningInsight = 'API đang có độ chính xác thấp - Cần thận trọng tối đa';
    }

    // === QUY TẮC TỰ HỌC 1: Liên tục sai cùng một loại → ĐẢO NGƯỢC ===
    if (consecutiveWrong >= 3 && lastWrongType) {
      const oppositePrediction = prediction === 'tai' ? 'xiu' : 'tai';
      return {
        shouldAdjust: true,
        adjustedPrediction: oppositePrediction,
        reason: `[HỌC MÁY] Thua liên tục ${consecutiveWrong} lần ${lastWrongType === 'tai' ? 'Tài' : 'Xỉu'} → Đảo ngược`
      };
    }

    // === QUY TẮC TỰ HỌC 2: Pattern lặp lại - Nếu Tài/Xỉu liên tục sai → TRÁNH ===
    if (prediction === 'tai' && taiFailPattern && confidence < 75) {
      return {
        shouldAdjust: true,
        adjustedPrediction: 'xiu',
        reason: `[PATTERN] Tài sai ${recentTaiPattern.length} lần liên tiếp → Chuyển Xỉu`
      };
    }

    if (prediction === 'xiu' && xiuFailPattern && confidence < 75) {
      return {
        shouldAdjust: true,
        adjustedPrediction: 'tai',
        reason: `[PATTERN] Xỉu sai ${recentXiuPattern.length} lần liên tiếp → Chuyển Tài`
      };
    }

    // === QUY TẮC TỰ HỌC 3: Tỉ lệ thắng quá thấp (< 25%) → TRÁNH HOÀN TOÀN ===
    if (prediction === 'tai' && taiStats.winRate < 25 && taiStats.total >= 4) {
      return {
        shouldAdjust: true,
        adjustedPrediction: 'xiu',
        reason: `[THỐNG KÊ] Tài chỉ thắng ${taiStats.winRate.toFixed(0)}% (${taiStats.correct}/${taiStats.total}) → Tránh Tài`
      };
    }

    if (prediction === 'xiu' && xiuStats.winRate < 25 && xiuStats.total >= 4) {
      return {
        shouldAdjust: true,
        adjustedPrediction: 'tai',
        reason: `[THỐNG KÊ] Xỉu chỉ thắng ${xiuStats.winRate.toFixed(0)}% (${xiuStats.correct}/${xiuStats.total}) → Tránh Xỉu`
      };
    }

    // === QUY TẮC TỰ HỌC 4: XU HƯỚNG RÕ RÀNG (chênh lệch > 35%) → THEO XU HƯỚNG ===
    const winRateDiff = Math.abs(taiStats.winRate - xiuStats.winRate);
    if (winRateDiff > 35 && Math.min(taiStats.total, xiuStats.total) >= 3) {
      const betterChoice = taiStats.winRate > xiuStats.winRate ? 'tai' : 'xiu';
      const betterName = betterChoice === 'tai' ? 'Tài' : 'Xỉu';
      const betterRate = betterChoice === 'tai' ? taiStats.winRate : xiuStats.winRate;

      if (prediction !== betterChoice && confidence < 80) {
        return {
          shouldAdjust: true,
          adjustedPrediction: betterChoice,
          reason: `[XU HƯỚNG] ${betterName} thắng ${betterRate.toFixed(0)}% (cao hơn ${winRateDiff.toFixed(0)}%) → Theo ${betterName}`
        };
      }
    }

    // === QUY TẮC TỰ HỌC 5: API accuracy thấp + Prediction có track record xấu → ĐẢO ===
    if (apiAccuracy.accuracy < 45 && confidence < 65) {
      const predWinRate = prediction === 'tai' ? taiStats.winRate : xiuStats.winRate;
      const predTotal = prediction === 'tai' ? taiStats.total : xiuStats.total;

      if (predWinRate < 40 && predTotal >= 3) {
        const oppositePrediction = prediction === 'tai' ? 'xiu' : 'tai';
        return {
          shouldAdjust: true,
          adjustedPrediction: oppositePrediction,
          reason: `[AI PHÂN TÍCH] API chính xác ${apiAccuracy.accuracy.toFixed(0)}% + ${prediction === 'tai' ? 'Tài' : 'Xỉu'} chỉ ${predWinRate.toFixed(0)}% → Đảo ngược an toàn`
        };
      }
    }

    // === QUY TẮC TỰ HỌC 6: 3 ván gần nhất đều sai + độ tin cậy thấp → CAO ĐỘ NGUY HIỂM ===
    const recent3Results = recent3.filter(x => x && x.kq_du_doan);
    const recent3Wrong = recent3Results.filter(x => x.kq_du_doan === 'sai').length;

    if (recent3Wrong >= 3 && confidence < 70) {
      const oppositePrediction = prediction === 'tai' ? 'xiu' : 'tai';
      return {
        shouldAdjust: true,
        adjustedPrediction: oppositePrediction,
        reason: `[CẢNH BÁO] 3 ván gần nhất đều SAI + độ tin cậy ${confidence}% → Bắt buộc đảo ngược`
      };
    }

    // === KẾT LUẬN: Prediction an toàn, không cần điều chỉnh ===
    console.log(`[AI ANALYSIS] Dự đoán ${prediction === 'tai' ? 'Tài' : 'Xỉu'} - API Accuracy: ${apiAccuracy.accuracy.toFixed(0)}% - Tài Win Rate: ${taiStats.winRate.toFixed(0)}% - Xỉu Win Rate: ${xiuStats.winRate.toFixed(0)}%`);

    return { 
      shouldAdjust: false, 
      adjustedPrediction: prediction, 
      reason: `Dự đoán hợp lệ (Confidence: ${confidence}%, API: ${apiAccuracy.accuracy.toFixed(0)}%)`
    };
  }

  function shouldReversePrediction(phien, confidence) {
    if (!reverseAlgorithm) return false;

    // Check if we already have a cached decision for this phien
    if (reverseCache[phien] !== undefined) {
      return reverseCache[phien];
    }

    // If confidence is low (below 60%), reverse 70% of the time
    // If confidence is high (above 60%), reverse only 30% of the time
    const reverseProbability = confidence < 60 ? 0.7 : 0.3;
    const randomValue = Math.random();
    const shouldReverse = randomValue < reverseProbability;

    // Cache the decision for this phien
    reverseCache[phien] = shouldReverse;

    // Clean up old cache entries (keep only last 100)
    const cacheKeys = Object.keys(reverseCache);
    if (cacheKeys.length > 100) {
      const oldestKeys = cacheKeys.slice(0, cacheKeys.length - 100);
      oldestKeys.forEach(key => delete reverseCache[key]);
    }

    return shouldReverse;
  }

  // ===== HỆ THỐNG QUẢN LÝ CỬA SỔ KÉO THẢI =====

  // Danh sách nhạc theo yêu cầu
  const musicPlaylist = [
    { title: "Forget About Her", url: "https://files.catbox.moe/55zufx.mp3" },
    { title: "Kiếp Đỏ Đen Drill Remix", url: "https://files.catbox.moe/932m9b.mp3" },
    { title: "Để Anh Lương Thiện", url: "https://files.catbox.moe/zhsvp3.mp3" },
    { title: "Lối Nhỏ", url: "https://files.catbox.moe/332003.mp3" },
    { title: "Qua Ngày Mai", url: "https://files.catbox.moe/w1oftd.mp3" },
    { title: "ON TOP", url: "https://files.catbox.moe/gvuhe6.mp3" },
    { title: "Anh Đi Nhé", url: "https://files.catbox.moe/2bsw9y.mp3" },
    { title: "Vở Kịch Của Em", url: "https://files.catbox.moe/myci2w.mp3" },
    { title: "MONO - EM LÀ", url: "https://files.catbox.moe/abc123.mp3" },
    { title: "KHÔNG BUÔNG X NẮNG CÓ MANG EM VỀ", url: "https://files.catbox.moe/def456.mp3" },
    { title: "Anh Vui - Phạm Kỳ", url: "https://files.catbox.moe/ghi789.mp3" },
    { title: "Khuôn Mặt Đáng Thương", url: "https://files.catbox.moe/jkl012.mp3" },
    { title: "Em hát ai nghe", url: "https://files.catbox.moe/mno345.mp3" }
  ];

  // Music player state
  let currentTrackIndex = 0;
  let isPlaying = false;
  let audio = new Audio();
  audio.volume = 0.5;

  // Get window elements
  const musicPlayerWindow = document.getElementById('music-player-window');
  const statisticsWindow = document.getElementById('statistics-window');
  const historyWindow = document.getElementById('history-window');
  const trendsWindow = document.getElementById('trends-window');
  const alertsWindow = document.getElementById('alerts-window');
  const performanceWindow = document.getElementById('performance-window');
  const riskWindow = document.getElementById('risk-window');
  const sessionWindow = document.getElementById('session-window');

  // Window management
  let highestZIndex = 10000;
  const windows = [musicPlayerWindow, statisticsWindow, historyWindow, trendsWindow, alertsWindow, performanceWindow, riskWindow, sessionWindow];

  // Initialize music track select
  const musicTrackSelect = document.getElementById('music-track-select');
  if (musicTrackSelect) {
    musicPlaylist.forEach((track, index) => {
      const option = document.createElement('option');
      option.value = index;
      option.textContent = track.title;
      musicTrackSelect.appendChild(option);
    });
  }

  // Window dragging system
  function setupWindowDragging() {
    windows.forEach(windowEl => {
      if (!windowEl) return;

      const titleBar = windowEl.querySelector('.window-title-bar');
      if (!titleBar) return;

      let isDragging = false;
      let startX, startY, initialLeft, initialTop;

      titleBar.addEventListener('mousedown', (e) => {
        if (e.target.closest('.window-btn')) return;
        isDragging = true;
        bringToFront(windowEl);
        const rect = windowEl.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        initialLeft = rect.left;
        initialTop = rect.top;
        windowEl.style.cursor = 'grabbing';
        e.preventDefault();
      });

      // Touch support for mobile
      titleBar.addEventListener('touchstart', (e) => {
        if (e.target.closest('.window-btn')) return;
        isDragging = true;
        bringToFront(windowEl);
        const rect = windowEl.getBoundingClientRect();
        const touch = e.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        initialLeft = rect.left;
        initialTop = rect.top;
        e.preventDefault();
      }, { passive: false });

      document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        let newLeft = initialLeft + deltaX;
        let newTop = initialTop + deltaY;

        // Keep window in viewport
        const maxLeft = window.innerWidth - windowEl.offsetWidth;
        const maxTop = window.innerHeight - windowEl.offsetHeight;
        newLeft = Math.max(0, Math.min(newLeft, maxLeft));
        newTop = Math.max(0, Math.min(newTop, maxTop));

        windowEl.style.left = newLeft + 'px';
        windowEl.style.top = newTop + 'px';
      });

      document.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        const touch = e.touches[0];
        const deltaX = touch.clientX - startX;
        const deltaY = touch.clientY - startY;
        let newLeft = initialLeft + deltaX;
        let newTop = initialTop + deltaY;

        // Keep window in viewport
        const maxLeft = window.innerWidth - windowEl.offsetWidth;
        const maxTop = window.innerHeight - windowEl.offsetHeight;
        newLeft = Math.max(0, Math.min(newLeft, maxLeft));
        newTop = Math.max(0, Math.min(newTop, maxTop));

        windowEl.style.left = newLeft + 'px';
        windowEl.style.top = newTop + 'px';
      }, { passive: false });

      document.addEventListener('mouseup', () => {
        isDragging = false;
        windowEl.style.cursor = '';
      });

      document.addEventListener('touchend', () => {
        isDragging = false;
      });
    });
  }

  // Bring window to front
  function bringToFront(windowEl) {
    highestZIndex++;
    windowEl.style.zIndex = highestZIndex;
  }

  // Show window with animation
  function showWindow(windowEl) {
    if (!windowEl) return;
    windowEl.classList.add('show');
    windowEl.classList.remove('minimized');
    bringToFront(windowEl);

    // Position in center if first time
    if (!windowEl.style.left) {
      const left = (window.innerWidth - windowEl.offsetWidth) / 2;
      const top = (window.innerHeight - windowEl.offsetHeight) / 2;
      windowEl.style.left = Math.max(0, left) + 'px';
      windowEl.style.top = Math.max(0, top) + 'px';
    }

    setTimeout(() => windowEl.classList.add('visible'), 10);
  }

  // Hide window with animation
  function hideWindow(windowEl) {
    if (!windowEl) return;
    windowEl.classList.remove('visible');
    setTimeout(() => windowEl.classList.remove('show'), 200);
  }

  // Setup window control buttons
  function setupWindowControls() {
    // Close buttons
    document.querySelectorAll('.close-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const windowId = btn.getAttribute('data-window-id');
        const windowEl = document.getElementById(windowId);
        hideWindow(windowEl);

        // Update toggle state
        const toggleId = 'toggle-' + windowId.replace('-window', '-window');
        const toggle = document.getElementById(toggleId);
        if (toggle) toggle.classList.remove('active');
      });
    });

    // Minimize buttons
    document.querySelectorAll('.minimize-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const windowId = btn.getAttribute('data-window-id');
        const windowEl = document.getElementById(windowId);
        if (windowEl) {
          windowEl.classList.toggle('minimized');
        }
      });
    });

    // Pin buttons
    document.querySelectorAll('.pin-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const windowId = btn.getAttribute('data-window-id');
        const windowEl = document.getElementById(windowId);
        if (windowEl) {
          windowEl.classList.toggle('pinned');
          btn.classList.toggle('pinned');
        }
      });
    });
  }

  // Music player functionality
  function setupMusicPlayer() {
    const playBtn = document.getElementById('music-play-btn');
    const prevBtn = document.getElementById('music-prev-btn');
    const nextBtn = document.getElementById('music-next-btn');
    const volumeControl = document.getElementById('music-volume');
    const volumeDisplay = document.getElementById('volume-display');
    const nowPlayingDisplay = document.getElementById('now-playing-display');
    const playIcon = document.getElementById('play-icon');
    const pauseIcon = document.getElementById('pause-icon');
    const progressBar = document.getElementById('music-progress-bar');
    const progressFill = document.getElementById('music-progress-fill');
    const currentTimeDisplay = document.getElementById('current-time');
    const totalTimeDisplay = document.getElementById('total-time');

    if (!playBtn) return;

    // Helper function to format time
    function formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // Load saved volume
    const savedVolume = GM_getValue('music_volume', 50);
    audio.volume = savedVolume / 100;
    if (volumeControl) volumeControl.value = savedVolume;
    if (volumeDisplay) volumeDisplay.textContent = savedVolume + '%';

    // Track selection via dropdown
    if (musicTrackSelect) {
      musicTrackSelect.addEventListener('change', () => {
        const selectedIndex = parseInt(musicTrackSelect.value);
        if (selectedIndex >= 0 && selectedIndex < musicPlaylist.length) {
          currentTrackIndex = selectedIndex;
          playTrack(currentTrackIndex);
        }
      });
    }

    // Play/Pause
    playBtn.addEventListener('click', () => {
      if (isPlaying) {
        audio.pause();
        isPlaying = false;
        if (playIcon) playIcon.style.display = 'block';
        if (pauseIcon) pauseIcon.style.display = 'none';
      } else {
        if (!audio.src) {
          playTrack(currentTrackIndex);
        } else {
          audio.play();
          isPlaying = true;
          if (playIcon) playIcon.style.display = 'none';
          if (pauseIcon) pauseIcon.style.display = 'block';
        }
      }
    });

    // Previous track
    prevBtn.addEventListener('click', () => {
      currentTrackIndex = (currentTrackIndex - 1 + musicPlaylist.length) % musicPlaylist.length;
      playTrack(currentTrackIndex);
    });

    // Next track
    nextBtn.addEventListener('click', () => {
      currentTrackIndex = (currentTrackIndex + 1) % musicPlaylist.length;
      playTrack(currentTrackIndex);
    });

    // Volume control
    if (volumeControl) {
      volumeControl.addEventListener('input', (e) => {
        const volume = parseInt(e.target.value);
        audio.volume = volume / 100;
        if (volumeDisplay) volumeDisplay.textContent = volume + '%';
        GM_setValue('music_volume', volume);
      });
    }

    // Progress bar click to seek
    if (progressBar) {
      progressBar.addEventListener('click', (e) => {
        const rect = progressBar.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        audio.currentTime = percent * audio.duration;
      });
    }

    // Update progress bar
    audio.addEventListener('timeupdate', () => {
      if (audio.duration) {
        const percent = (audio.currentTime / audio.duration) * 100;
        if (progressFill) progressFill.style.width = percent + '%';
        if (currentTimeDisplay) currentTimeDisplay.textContent = formatTime(audio.currentTime);
        if (totalTimeDisplay) totalTimeDisplay.textContent = formatTime(audio.duration);
      }
    });

    // Update duration when metadata loads
    audio.addEventListener('loadedmetadata', () => {
      if (totalTimeDisplay) totalTimeDisplay.textContent = formatTime(audio.duration);
    });

    // Auto-play next track when current ends
    audio.addEventListener('ended', () => {
      currentTrackIndex = (currentTrackIndex + 1) % musicPlaylist.length;
      playTrack(currentTrackIndex);
    });

    function playTrack(index) {
      const track = musicPlaylist[index];
      if (!track) return;

      audio.src = track.url;
      audio.play().then(() => {
        isPlaying = true;
        if (playIcon) playIcon.style.display = 'none';
        if (pauseIcon) pauseIcon.style.display = 'block';
        if (nowPlayingDisplay) nowPlayingDisplay.textContent = 'Đang phát: ' + track.title;
        if (musicTrackSelect) musicTrackSelect.value = index;
        GM_setValue('last_track_index', index);
      }).catch(err => {
        console.error('Error playing track:', err);
        if (nowPlayingDisplay) nowPlayingDisplay.textContent = 'Lỗi phát nhạc';
      });
    }

    // Resume last track if saved
    const lastTrackIndex = GM_getValue('last_track_index', 0);
    if (lastTrackIndex >= 0 && lastTrackIndex < musicPlaylist.length) {
      currentTrackIndex = lastTrackIndex;
      if (musicTrackSelect) musicTrackSelect.value = currentTrackIndex;
      if (nowPlayingDisplay) nowPlayingDisplay.textContent = musicPlaylist[currentTrackIndex].title;
    }
  }

  // Setup window toggles
  function setupWindowToggles() {
    const toggleMusic = document.getElementById('toggle-music-window');
    const toggleStats = document.getElementById('toggle-statistics-window');
    const toggleHistory = document.getElementById('toggle-history-window');
    const toggleTrends = document.getElementById('toggle-trends-window');
    const toggleAlerts = document.getElementById('toggle-alerts-window');
    const togglePerformance = document.getElementById('toggle-performance-window');
    const toggleRisk = document.getElementById('toggle-risk-window');
    const toggleSession = document.getElementById('toggle-session-window');

    // Setup category collapse/expand
    const categoryHeaders = document.querySelectorAll('.category-header');
    categoryHeaders.forEach(header => {
      header.addEventListener('click', () => {
        const categoryId = header.getAttribute('data-category');
        const content = document.querySelector(`[data-category-content="${categoryId}"]`);

        if (content) {
          header.classList.toggle('collapsed');
          content.classList.toggle('collapsed');
        }
      });
    });

    if (toggleMusic) {
      toggleMusic.addEventListener('click', () => {
        toggleMusic.classList.toggle('active');
        if (toggleMusic.classList.contains('active')) {
          showWindow(musicPlayerWindow);
        } else {
          hideWindow(musicPlayerWindow);
        }
      });
    }

    if (toggleStats) {
      toggleStats.addEventListener('click', () => {
        toggleStats.classList.toggle('active');
        if (toggleStats.classList.contains('active')) {
          showWindow(statisticsWindow);
          updateStatisticsWindow();
        } else {
          hideWindow(statisticsWindow);
        }
      });
    }

    if (toggleHistory) {
      toggleHistory.addEventListener('click', () => {
        toggleHistory.classList.toggle('active');
        if (toggleHistory.classList.contains('active')) {
          showWindow(historyWindow);
          updateHistoryWindow();
          if (historyRefreshIntervalId) {
            clearInterval(historyRefreshIntervalId);
          }
          historyRefreshIntervalId = setInterval(async () => {
            await fetchPredictionHistory();
            updateHistoryWindow();
          }, 5000);
        } else {
          hideWindow(historyWindow);
          if (historyRefreshIntervalId) {
            clearInterval(historyRefreshIntervalId);
            historyRefreshIntervalId = null;
          }
        }
      });
    }

    if (toggleTrends) {
      toggleTrends.addEventListener('click', async () => {
        toggleTrends.classList.toggle('active');
        if (toggleTrends.classList.contains('active')) {
          showWindow(trendsWindow);
          if (predictionHistory.length === 0) {
            await fetchPredictionHistory();
          }
          updateTrendsWindow();
        } else {
          hideWindow(trendsWindow);
        }
      });
    }

    if (toggleAlerts) {
      toggleAlerts.addEventListener('click', () => {
        toggleAlerts.classList.toggle('active');
        if (toggleAlerts.classList.contains('active')) {
          showWindow(alertsWindow);
          updateAlertsWindow();
        } else {
          hideWindow(alertsWindow);
        }
      });
    }

    // NEW: Professional Windows Toggles
    if (togglePerformance) {
      togglePerformance.addEventListener('click', () => {
        togglePerformance.classList.toggle('active');
        if (togglePerformance.classList.contains('active')) {
          showWindow(performanceWindow);
          updatePerformanceWindow();
        } else {
          hideWindow(performanceWindow);
        }
      });
    }

    if (toggleRisk) {
      toggleRisk.addEventListener('click', () => {
        toggleRisk.classList.toggle('active');
        if (toggleRisk.classList.contains('active')) {
          showWindow(riskWindow);
          updateRiskWindow();
        } else {
          hideWindow(riskWindow);
        }
      });
    }

    if (toggleSession) {
      toggleSession.addEventListener('click', () => {
        toggleSession.classList.toggle('active');
        if (toggleSession.classList.contains('active')) {
          showWindow(sessionWindow);
          updateSessionWindow();
        } else {
          hideWindow(sessionWindow);
        }
      });
    }
  }

  // Update statistics window with real API data
  function updateStatisticsWindow() {
    if (!predictionHistory || predictionHistory.length === 0) return;

    const stats = calculateStats(predictionHistory);
    const totalSessions = predictionHistory.length;

    // Calculate average confidence
    let totalConfidence = 0;
    let confidentCount = 0;
    predictionHistory.forEach(item => {
      if (item && item.ti_le) {
        const confidence = parseFloat(item.ti_le);
        if (!isNaN(confidence)) {
          totalConfidence += confidence;
          confidentCount++;
        }
      }
    });
    const avgConfidence = confidentCount > 0 ? (totalConfidence / confidentCount).toFixed(1) : 0;

    document.getElementById('stats-win-rate').textContent = stats.winRate + '%';
    document.getElementById('stats-win-streak').textContent = stats.currentWinStreak;
    document.getElementById('stats-loss-streak').textContent = stats.currentLossStreak;
    document.getElementById('stats-total-sessions').textContent = totalSessions;
    document.getElementById('stats-avg-confidence').textContent = avgConfidence + '%';
  }

  // Update history window with real API data
  function updateHistoryWindow() {
    const historyListDisplay = document.getElementById('history-list-display');
    if (!historyListDisplay) return;

    if (!predictionHistory || predictionHistory.length === 0) {
      historyListDisplay.innerHTML = '<div style="text-align:center; opacity:0.6; padding:10px;">Chưa có dữ liệu</div>';
      return;
    }

    let html = '';
    predictionHistory.forEach(item => {
      if (!item) return;

      const phien = item.phien || 'N/A';
      const prediction = item.du_doan || '';
      const result = item.kq_du_doan || '';
      const tiLe = item.ti_le || '';
      const timestamp = item.timestamp ? new Date(item.timestamp).toLocaleString('vi-VN') : '';

      let predictionText = prediction === 'tai' ? 'Tài' : (prediction === 'xiu' ? 'Xỉu' : prediction);
      let predictionClass = prediction === 'tai' ? 'color-tai' : (prediction === 'xiu' ? 'color-xiu' : '');

      let resultIcon = '';
      if (result === 'dung') {
        resultIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" stroke-width="2" style="vertical-align: middle;"><path d="M20 6L9 17L4 12"/></svg>';
      } else if (result === 'sai') {
        resultIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f44336" stroke-width="2" style="vertical-align: middle;"><path d="M18 6L6 18M6 6l12 12"/></svg>';
      } else {
        resultIcon = '<span style="opacity:0.5;">-</span>';
      }

      html += `
        <div class="history-item">
          <div>#${phien}</div>
          <div class="${predictionClass}">${predictionText} (${tiLe}%)</div>
          ${resultIcon}
        </div>
      `;
    });

    historyListDisplay.innerHTML = html;

    // Date filter
    const dateFilter = document.getElementById('history-date-filter');
    if (dateFilter) {
      dateFilter.addEventListener('change', (e) => {
        const selectedDate = e.target.value;
        if (!selectedDate) {
          updateHistoryWindow();
          return;
        }

        const filtered = predictionHistory.filter(item => {
          if (!item || !item.timestamp) return false;
          const itemDate = new Date(item.timestamp).toISOString().split('T')[0];
          return itemDate === selectedDate;
        });

        // Display filtered results
        let filteredHtml = '';
        filtered.forEach(item => {
          // Same rendering logic as above
          const phien = item.phien || 'N/A';
          const prediction = item.du_doan || '';
          const result = item.kq_du_doan || '';
          const tiLe = item.ti_le || '';
          let predictionText = prediction === 'tai' ? 'Tài' : (prediction === 'xiu' ? 'Xỉu' : prediction);
          let predictionClass = prediction === 'tai' ? 'color-tai' : (prediction === 'xiu' ? 'color-xiu' : '');
          let resultIcon = result === 'dung' ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" stroke-width="2" style="vertical-align: middle;"><path d="M20 6L9 17L4 12"/></svg>' : (result === 'sai' ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f44336" stroke-width="2" style="vertical-align: middle;"><path d="M18 6L6 18M6 6l12 12"/></svg>' : '<span style="opacity:0.5;">-</span>');

          filteredHtml += `
            <div class="history-item">
              <div>#${phien}</div>
              <div class="${predictionClass}">${predictionText} (${tiLe}%)</div>
              ${resultIcon}
            </div>
          `;
        });

        historyListDisplay.innerHTML = filteredHtml || '<div style="text-align:center; opacity:0.6; padding:10px;">Không có dữ liệu cho ngày này</div>';
      });
    }
  }

  // Update trends window with real API data - using LINE CHART
  function updateTrendsWindow() {
    const trendChartDisplay = document.getElementById('trend-chart-display');
    if (!trendChartDisplay) return;

    const recent = (predictionHistory || []).slice(0, 20).reverse();
    let taiCount = 0;
    let xiuCount = 0;

    if (!recent || recent.length === 0) {
      trendChartDisplay.innerHTML = '<div style="text-align:center; padding:20px; opacity:0.6;">Chưa có dữ liệu</div>';
      const taiPercentEl = document.getElementById('trend-tai-percent');
      const xiuPercentEl = document.getElementById('trend-xiu-percent');
      if (taiPercentEl) taiPercentEl.textContent = '0%';
      if (xiuPercentEl) xiuPercentEl.textContent = '0%';
      return;
    }

    // Create canvas for line chart
    trendChartDisplay.innerHTML = '<canvas id="trend-line-canvas" width="400" height="100"></canvas>';
    const canvas = document.getElementById('trend-line-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Prepare data points
    const dataPoints = [];
    for (const item of recent) {
      if (!item || !item.du_doan) continue;

      if (item.du_doan === 'tai') {
        dataPoints.push(1);
        taiCount++;
      } else if (item.du_doan === 'xiu') {
        dataPoints.push(0);
        xiuCount++;
      }
    }

    if (dataPoints.length === 0) return;

    // Draw grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (height / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw line chart
    const stepX = width / (dataPoints.length - 1 || 1);
    const stepY = height;

    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, 'rgba(33, 150, 243, 0.3)');
    gradient.addColorStop(1, 'rgba(244, 67, 54, 0.3)');

    // Draw filled area under line
    ctx.beginPath();
    ctx.moveTo(0, height - (dataPoints[0] * stepY));
    for (let i = 0; i < dataPoints.length; i++) {
      const x = i * stepX;
      const y = height - (dataPoints[i] * stepY);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw line
    ctx.beginPath();
    ctx.moveTo(0, height - (dataPoints[0] * stepY));
    for (let i = 0; i < dataPoints.length; i++) {
      const x = i * stepX;
      const y = height - (dataPoints[i] * stepY);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#4CAF50';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw points
    for (let i = 0; i < dataPoints.length; i++) {
      const x = i * stepX;
      const y = height - (dataPoints[i] * stepY);

      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 2 * Math.PI);
      ctx.fillStyle = dataPoints[i] === 1 ? '#2196F3' : '#F44336';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const total = taiCount + xiuCount;
    if (total > 0) {
      const taiPercent = ((taiCount / total) * 100).toFixed(1);
      const xiuPercent = ((xiuCount / total) * 100).toFixed(1);

      const taiPercentEl = document.getElementById('trend-tai-percent');
      const xiuPercentEl = document.getElementById('trend-xiu-percent');

      if (taiPercentEl) taiPercentEl.textContent = taiPercent + '%';
      if (xiuPercentEl) xiuPercentEl.textContent = xiuPercent + '%';
    } else {
      const taiPercentEl = document.getElementById('trend-tai-percent');
      const xiuPercentEl = document.getElementById('trend-xiu-percent');
      if (taiPercentEl) taiPercentEl.textContent = '0%';
      if (xiuPercentEl) xiuPercentEl.textContent = '0%';
    }
  }

  // Update alerts window
  function updateAlertsWindow(apiData) {
    const alertMessageDisplay = document.getElementById('alert-message-display');
    if (!alertMessageDisplay) return;

    const phienEl = document.getElementById('data-phien');
    const currentPhien = phienEl ? phienEl.textContent : 'N/A';
    const duDoanEl = document.getElementById('data-du-doan');
    const currentPrediction = duDoanEl ? duDoanEl.textContent : '';
    const tiLeEl = document.getElementById('data-ti-le');
    const currentConfidence = tiLeEl ? tiLeEl.textContent : '';

    if (currentPhien === 'Đang tải...' || currentPhien.includes('Đang dự đoán') || !currentPrediction || currentPrediction.includes('Đang dự đoán')) {
      alertMessageDisplay.innerHTML = '<div style="text-align: center; padding: 10px;"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FF9800" stroke-width="2" style="animation: spin 1s linear infinite;"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg><div style="margin-top: 10px;">Đang chờ dữ liệu phiên mới...</div></div><style>@keyframes spin{to{transform:rotate(360deg)}}</style>';
      return;
    }

    // Parse confidence from ti_le_thang
    const confidenceMatch = currentConfidence.match(/(\d+)%/);
    const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : 50;

    // Analyze prediction history for intelligent alerts
    const recentHistory = (predictionHistory || []).slice(0, 20);
    const last10 = recentHistory.slice(0, 10);
    const last5 = recentHistory.slice(0, 5);

    // Calculate accuracy
    let correctIn10 = 0, wrongIn10 = 0;
    let correctIn5 = 0, wrongIn5 = 0;
    last10.forEach(item => {
      if (item && item.kq_du_doan === 'dung') correctIn10++;
      else if (item && item.kq_du_doan === 'sai') wrongIn10++;
    });
    last5.forEach(item => {
      if (item && item.kq_du_doan === 'dung') correctIn5++;
      else if (item && item.kq_du_doan === 'sai') wrongIn5++;
    });

    const accuracy10 = last10.length > 0 ? Math.round((correctIn10 / last10.length) * 100) : 0;
    const accuracy5 = last5.length > 0 ? Math.round((correctIn5 / last5.length) * 100) : 0;

    // Detect patterns
    let consecutiveWins = 0, consecutiveLosses = 0;
    let sameResultStreak = 0;
    let lastResult = null;

    for (const item of last10) {
      if (!item || !item.kq_du_doan) break;
      if (item.kq_du_doan === 'dung') {
        consecutiveWins++;
        consecutiveLosses = 0;
      } else if (item.kq_du_doan === 'sai') {
        consecutiveLosses++;
        consecutiveWins = 0;
      }

      // Check same prediction result streak
      if (lastResult === null) lastResult = item.du_doan;
      if (item.du_doan === lastResult) {
        sameResultStreak++;
      } else {
        break;
      }
    }

    // Build intelligent alert message
    let alertHTML = '<div style="line-height: 1.8; font-size: 13px;">';
    alertHTML += '<div style="font-size: 18px; font-weight: bold; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid rgba(255,255,255,0.3);">[PHÂN TÍCH] Phiên #' + currentPhien.replace('#', '') + '</div>';

    // Overall status
    let statusIcon = '[OK]';
    let statusText = 'AN TOÀN - Có thể tiếp tục';
    let statusColor = '#4CAF50';

    if (wrongIn5 >= 3) {
      statusIcon = '[!!!]';
      statusText = 'NGUY HIỂM - Đang sai nhiều!';
      statusColor = '#f44336';
    } else if (wrongIn5 >= 2) {
      statusIcon = '[!]';
      statusText = 'CẢNH BÁO - Cân nhắc kỹ!';
      statusColor = '#FF9800';
    } else if (correctIn5 >= 4) {
      statusIcon = '[HOT]';
      statusText = 'CỰC TỐT - Cầu đẹp!';
      statusColor = '#FFD700';
    } else if (correctIn5 >= 3) {
      statusIcon = '[+]';
      statusText = 'TỐT - Nên theo cầu';
      statusColor = '#4CAF50';
    }

    alertHTML += `<div style="background: ${statusColor}22; border-left: 4px solid ${statusColor}; padding: 12px; margin-bottom: 12px; border-radius: 4px;">`;
    alertHTML += `<div style="font-size: 16px; font-weight: bold; color: ${statusColor};">${statusIcon} ${statusText}</div>`;
    alertHTML += '</div>';

    // Detailed analysis
    alertHTML += '<div style="background: rgba(0,0,0,0.2); padding: 10px; border-radius: 6px; margin-bottom: 10px;">';
    alertHTML += '<div style="font-weight: bold; margin-bottom: 8px;">[Thống kê] gần đây:</div>';
    alertHTML += `<div style="margin-left: 10px;">• 5 ván gần nhất: <span style="color: ${correctIn5 >= 3 ? '#4CAF50' : '#f44336'}; font-weight: bold;">${correctIn5} đúng / ${wrongIn5} sai (${accuracy5}%)</span></div>`;
    alertHTML += `<div style="margin-left: 10px;">• 10 ván gần nhất: <span style="color: ${correctIn10 >= 6 ? '#4CAF50' : '#FF9800'}; font-weight: bold;">${correctIn10} đúng / ${wrongIn10} sai (${accuracy10}%)</span></div>`;
    alertHTML += '</div>';

    // Win/Loss streaks
    if (consecutiveWins >= 3) {
      alertHTML += '<div style="background: linear-gradient(135deg, #4CAF50 0%, #8BC34A 100%); padding: 10px; border-radius: 6px; margin-bottom: 10px;">';
      alertHTML += `<div style="font-weight: bold;">[HOT] Chuỗi thắng ${consecutiveWins} ván liên tiếp!</div>`;
      alertHTML += '<div style="margin-top: 4px; font-size: 12px;">> Đề xuất: CẦU ĐẸP - NÊN THEO!</div>';
      alertHTML += '</div>';
    } else if (consecutiveLosses >= 3) {
      alertHTML += '<div style="background: linear-gradient(135deg, #f44336 0%, #e91e63 100%); padding: 10px; border-radius: 6px; margin-bottom: 10px;">';
      alertHTML += `<div style="font-weight: bold;">[X] Chuỗi thua ${consecutiveLosses} ván liên tiếp!</div>`;
      alertHTML += '<div style="margin-top: 4px; font-size: 12px;">> Đề xuất: NGỪNG hoặc GIẢM MỨC CƯỢC!</div>';
      alertHTML += '</div>';
    } else if (consecutiveWins >= 2) {
      alertHTML += '<div style="background: rgba(76,175,80,0.3); padding: 8px; border-radius: 4px; margin-bottom: 8px;">';
      alertHTML += `<div>[+] Đang có ${consecutiveWins} ván đúng liên tiếp</div>`;
      alertHTML += '<div style="margin-top: 4px; font-size: 12px;">> Tiếp tục theo xu hướng</div>';
      alertHTML += '</div>';
    } else if (consecutiveLosses >= 2) {
      alertHTML += '<div style="background: rgba(244,67,54,0.3); padding: 8px; border-radius: 4px; margin-bottom: 8px;">';
      alertHTML += `<div>[!] Đang sai ${consecutiveLosses} ván liên tiếp</div>`;
      alertHTML += '<div style="margin-top: 4px; font-size: 12px;">> Cân nhắc kỹ trước khi tiếp tục</div>';
      alertHTML += '</div>';
    }

    // Same result streak warning
    if (sameResultStreak >= 4) {
      alertHTML += '<div style="background: rgba(255,152,0,0.3); padding: 8px; border-radius: 4px; margin-bottom: 8px;">';
      alertHTML += `<div>[*] ${sameResultStreak} ván ${lastResult === 'tai' ? 'Tài' : 'Xỉu'} liên tiếp</div>`;
      alertHTML += '<div style="margin-top: 4px; font-size: 12px;">> Chuỗi dài có thể đảo chiều bất cứ lúc nào</div>';
      alertHTML += '</div>';
    }

    // Confidence analysis
    alertHTML += '<div style="background: rgba(0,0,0,0.2); padding: 10px; border-radius: 6px; margin-bottom: 10px;">';
    alertHTML += '<div style="font-weight: bold; margin-bottom: 8px;">[Độ tin cậy] dự đoán:</div>';
    if (confidence >= 80) {
      alertHTML += `<div style="margin-left: 10px; color: #4CAF50;">[OK] CỰC CAO (${confidence}%) - Rất đáng tin!</div>`;
    } else if (confidence >= 70) {
      alertHTML += `<div style="margin-left: 10px; color: #8BC34A;">[OK] Cao (${confidence}%) - Đáng tin cậy</div>`;
    } else if (confidence >= 60) {
      alertHTML += `<div style="margin-left: 10px; color: #FFC107;">[~] Trung bình (${confidence}%) - Thận trọng</div>`;
    } else if (confidence >= 50) {
      alertHTML += `<div style="margin-left: 10px; color: #FF9800;">[!] Thấp (${confidence}%) - Rủi ro cao!</div>`;
    } else {
      alertHTML += `<div style="margin-left: 10px; color: #f44336;">[!!!] RẤT THẤP (${confidence}%) - CỰC KỲ RỦI RO!</div>`;
    }
    alertHTML += '</div>';

    // Final recommendation
    alertHTML += '<div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 12px; border-radius: 6px; font-weight: bold; text-align: center;">';
    if (wrongIn5 >= 3 || confidence < 50) {
      alertHTML += '> KHUYẾN CÁO: KHÔNG NÊN CHƠI PHIÊN NÀY!';
    } else if (wrongIn5 >= 2) {
      alertHTML += '> KHUYẾN CÁO: Giảm mức cược, chơi thận trọng';
    } else if (correctIn5 >= 4 && confidence >= 70) {
      alertHTML += '> KHUYẾN CÁO: CẦU ĐẸP - NÊN THAM GIA!';
    } else if (correctIn5 >= 3) {
      alertHTML += '> KHUYẾN CÁO: Có thể chơi với mức cược hợp lý';
    } else {
      alertHTML += '> KHUYẾN CÁO: Theo dõi thêm trước khi quyết định';
    }
    alertHTML += '</div>';

    alertHTML += '</div>';

    alertMessageDisplay.innerHTML = alertHTML;
  }

  // NEW: Update Performance Analytics Window
  function updatePerformanceWindow() {
    if (!predictionHistory || predictionHistory.length === 0) return;

    const last20 = predictionHistory.slice(0, 20);
    let correct = 0, wrong = 0;

    last20.forEach(item => {
      if (item && item.kq_du_doan === 'dung') correct++;
      else if (item && item.kq_du_doan === 'sai') wrong++;
    });

    const total = correct + wrong;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

    const perfAccuracyEl = document.getElementById('perf-accuracy');
    const perfTotalEl = document.getElementById('perf-total');
    const perfSuccessEl = document.getElementById('perf-success');
    const perfFailEl = document.getElementById('perf-fail');
    const perfBarEl = document.getElementById('perf-bar');

    if (perfAccuracyEl) perfAccuracyEl.textContent = accuracy + '%';
    if (perfTotalEl) perfTotalEl.textContent = total;
    if (perfSuccessEl) perfSuccessEl.textContent = correct;
    if (perfFailEl) perfFailEl.textContent = wrong;
    if (perfBarEl) {
      perfBarEl.style.width = accuracy + '%';
      perfBarEl.textContent = accuracy + '%';
      perfBarEl.style.background = accuracy >= 70 ? 'linear-gradient(90deg, #4CAF50, #8BC34A)' : 
                                    accuracy >= 50 ? 'linear-gradient(90deg, #FFC107, #FF9800)' : 
                                    'linear-gradient(90deg, #f44336, #e91e63)';
    }
  }

  // NEW: Update Risk Management Window
  function updateRiskWindow() {
    if (!predictionHistory || predictionHistory.length === 0) return;

    const last10 = predictionHistory.slice(0, 10);
    let consecutiveLosses = 0;

    for (const item of last10) {
      if (!item || !item.kq_du_doan) break;
      if (item.kq_du_doan === 'sai') {
        consecutiveLosses++;
      } else {
        break;
      }
    }

    const riskLevelEl = document.getElementById('risk-level');
    const riskLossStreakEl = document.getElementById('risk-loss-streak');
    const riskSuggestionEl = document.getElementById('risk-suggestion');

    let riskLevel = 'Thấp';
    let riskColor = '#4CAF50';
    let suggestion = 'Tiếp tục giao dịch an toàn';

    if (consecutiveLosses >= 5) {
      riskLevel = 'Cực cao';
      riskColor = '#f44336';
      suggestion = 'DỪNG NGAY! Chờ cơ hội tốt hơn';
    } else if (consecutiveLosses >= 3) {
      riskLevel = 'Cao';
      riskColor = '#FF9800';
      suggestion = 'Giảm mức cược hoặc nghỉ';
    } else if (consecutiveLosses >= 2) {
      riskLevel = 'Trung bình';
      riskColor = '#FFC107';
      suggestion = 'Thận trọng, cân nhắc kỹ';
    }

    if (riskLevelEl) {
      riskLevelEl.textContent = riskLevel;
      riskLevelEl.style.color = riskColor;
    }
    if (riskLossStreakEl) riskLossStreakEl.textContent = consecutiveLosses;
    if (riskSuggestionEl) riskSuggestionEl.textContent = suggestion;
  }

  // NEW: Update Session Report Window
  let sessionStartTime = Date.now();
  let sessionProfit = 0;
  let sessionTrades = 0;

  function updateSessionWindow() {
    const sessionTimeEl = document.getElementById('session-time');
    const sessionProfitEl = document.getElementById('session-profit');
    const sessionTradesEl = document.getElementById('session-trades');
    const sessionWinrateEl = document.getElementById('session-winrate');

    const timeElapsed = Math.round((Date.now() - sessionStartTime) / 60000);
    const wins = predictionHistory ? predictionHistory.filter(p => p && p.kq_du_doan === 'dung').length : 0;
    const total = predictionHistory ? predictionHistory.length : 0;
    const winrate = total > 0 ? Math.round((wins / total) * 100) : 0;

    if (sessionTimeEl) sessionTimeEl.textContent = timeElapsed + ' phút';
    if (sessionProfitEl) {
      sessionProfitEl.textContent = (sessionProfit >= 0 ? '+' : '') + sessionProfit + 'đ';
      sessionProfitEl.style.color = sessionProfit >= 0 ? '#4CAF50' : '#f44336';
    }
    if (sessionTradesEl) sessionTradesEl.textContent = total;
    if (sessionWinrateEl) sessionWinrateEl.textContent = winrate + '%';
  }

  // Initialize window system
  setupWindowDragging();
  setupWindowControls();
  setupMusicPlayer();
  setupWindowToggles();

  // Khởi tạo widget chính
  function initializeWidget() {
    // Load saved settings and initialize all toggles
    if (reverseAlgorithm) toggleReverse.classList.add('active');
    if (soundEnabled) toggleSound.classList.add('active');
    if (notificationEnabled) toggleNotification.classList.add('active');

    // Initialize pattern detection toggle
    const togglePattern = document.getElementById('toggle-pattern');
    if (patternDetection && togglePattern) {
      togglePattern.classList.add('active');
    }

    // Initialize dark mode toggle
    const toggleDark = document.getElementById('toggle-dark');
    if (darkMode && toggleDark) {
      toggleDark.classList.add('active');
      document.body.classList.add('dark-mode');
    }

    // Initialize fast mode toggle
    const toggleFast = document.getElementById('toggle-fast');
    if (fastMode && toggleFast) {
      toggleFast.classList.add('active');
    }

    // Initialize voice toggle
    const toggleVoice = document.getElementById('toggle-voice');
    if (voiceEnabled && toggleVoice) {
      toggleVoice.classList.add('active');
    }

    // Initialize anti-greed
    if (antiGreed) {
      toggleAntiGreed.classList.add('active');
      capitalInputContainer.style.display = 'block';
      if (userCapital > 0) {
        betInfo.style.display = 'block';
        betAmountDisplay.style.display = 'block';
      }
    }
    refreshIntervalInput.value = refreshInterval;

    // Fetch initial history for stats - always update UI even if empty
    fetchPredictionHistory().then(history => {
      predictionHistory = history || [];
      // Always update UI to clear loading state and show proper empty state
      updateHistoryDisplay();
      updateStats();
      updateTrendChart(predictionHistory);
      // Update new windows if they're open
      updateStatisticsWindow();
      updateHistoryWindow();
      updateTrendsWindow();
      updateAlertsWindow();
      console.log('Prediction history loaded:', predictionHistory.length, 'items');
    }).catch(err => {
      console.error('Failed to load prediction history:', err);
      // Still update UI to show empty state instead of stuck loading
      predictionHistory = [];
      updateHistoryDisplay();
    });

    let isUpdating = false;

    // Cập nhật dữ liệu từ API
    async function updateData() {
      if (isUpdating) {
        console.log('Update already in progress, skipping...');
        return;
      }

      isUpdating = true;
      try {
        const response = await fetch(apiUrl, { method: 'GET' });
        if (!response.ok) throw new Error('API request failed');
        const data = await response.json();

        const currentPhien = data.phien ?? 'N/A';

        // Check if phien has changed
        if (lastPhien !== null && lastPhien !== currentPhien) {
          // New session detected - keep old results for 10 seconds first
          console.log(`New session #${currentPhien} detected. Keeping old results for 10s...`);

          // Store pending prediction (DON'T update lastPhien yet!)
          pendingPrediction = data;

          // Wait 10 seconds before showing "Đang phân tích..."
          setTimeout(() => {
            if (pendingPrediction && pendingPrediction.phien === currentPhien) {
              // Show analyzing state - HIDE prediction and confidence rows completely
              phienEl.textContent = '#' + currentPhien;

              // Clear old prediction content and remove styling
              duDoanEl.textContent = '';
              tiLeEl.textContent = '';
              duDoanEl.classList.remove('color-tai', 'color-xiu', 'blinking-text');

              // Hide entire prediction and confidence rows
              if (predictionRow) predictionRow.style.display = 'none';
              if (confidenceRow) confidenceRow.style.display = 'none';

              // Hide confidence bar during analysis
              const confidenceBar = document.getElementById('confidence-bar');
              if (confidenceBar) confidenceBar.style.display = 'none';

              // Hide widget controls during analyzing
              const widgetControls = document.getElementById('widget-controls');
              if (widgetControls) widgetControls.style.display = 'none';

              // Show analyzing indicator below phien
              const analyzingEl = document.getElementById('analyzing-indicator');
              if (!analyzingEl) {
                const newAnalyzingEl = document.createElement('div');
                newAnalyzingEl.id = 'analyzing-indicator';
                newAnalyzingEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:4px; animation: spin 1s linear infinite;"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>Đang phân tích...';
                newAnalyzingEl.style.color = '#FF9800';
                newAnalyzingEl.style.fontWeight = '600';
                newAnalyzingEl.style.fontSize = '11px';
                newAnalyzingEl.style.padding = '3px 0';
                phienEl.parentElement.insertAdjacentElement('afterend', newAnalyzingEl);
              } else {
                analyzingEl.style.display = 'block';
              }

              // Add spin animation if not exists
              if (!document.getElementById('spin-animation-style')) {
                const styleEl = document.createElement('style');
                styleEl.id = 'spin-animation-style';
                styleEl.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
                document.head.appendChild(styleEl);
              }

              // Random delay between 15-18 seconds
              const delaySeconds = Math.floor(Math.random() * (18 - 15 + 1)) + 15;
              console.log(`Analyzing prediction... Waiting ${delaySeconds}s before revealing...`);

              // Wait before showing actual prediction
              setTimeout(() => {
                if (pendingPrediction && pendingPrediction.phien === currentPhien) {
                  // Hide analyzing indicator
                  const analyzingEl = document.getElementById('analyzing-indicator');
                  if (analyzingEl) analyzingEl.style.display = 'none';

                  // Show prediction and confidence rows again
                  if (predictionRow) predictionRow.style.display = '';
                  if (confidenceRow) confidenceRow.style.display = '';

                  // Show widget controls again
                  const widgetControls = document.getElementById('widget-controls');
                  if (widgetControls) widgetControls.style.display = '';

                  // NOW update lastPhien to prevent re-processing
                  lastPhien = currentPhien;

                  applyPrediction(pendingPrediction);
                  pendingPrediction = null;
                }
              }, delaySeconds * 1000);
            }
          }, 10000); // 10 seconds delay before showing "Đang phân tích..."
        } else if (pendingPrediction && pendingPrediction.phien === currentPhien) {
          // Still processing this session - ignore duplicate calls
          console.log('Still processing session #' + currentPhien + ', ignoring...');
          return;
        } else {
          // Same session or first load - apply immediately
          if (lastPhien === null) {
            lastPhien = currentPhien;
          }
          applyPrediction(data);
        }

      } catch (err) {
        console.error('Lỗi khi lấy dữ liệu API:', err);
        phienEl.textContent = 'Lỗi API';
        duDoanEl.textContent = '...';
        tiLeEl.textContent = '...';
        duDoanEl.classList.remove('color-tai', 'color-xiu');

        // Update connection status to red on error
        const connectionStatus = document.getElementById('connection-status');
        if (connectionStatus) {
          connectionStatus.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="vertical-align: middle; color: #F44336;">
            <circle cx="12" cy="12" r="10"/>
          </svg>`;
        }
      } finally {
        isUpdating = false;
      }
    }

    // Helper function to apply prediction to UI
    function applyPrediction(data) {
      const currentPhien = data.phien ?? 'N/A';
      phienEl.textContent = '#' + currentPhien;

      // Get confidence level (from ti_le_thang or thuat_toan_confidence)
      const tiLeMatch = data.ti_le_thang?.match(/(\d+)%/);
      const confidence = tiLeMatch ? parseInt(tiLeMatch[1]) : (data.thuat_toan_confidence || 50);

      // Normalize prediction format (handle both "Tài"/"Xỉu" and "tai"/"xiu")
      let originalPrediction = data.du_doan;
      if (originalPrediction === 'Tài') originalPrediction = 'tai';
      if (originalPrediction === 'Xỉu') originalPrediction = 'xiu';

      let finalPrediction = originalPrediction;

      // ADVANCED: Professional prediction validation with history learning
      const validatedPrediction = validatePredictionWithHistory(originalPrediction, confidence, predictionHistory);
      if (validatedPrediction.shouldAdjust) {
        finalPrediction = validatedPrediction.adjustedPrediction;
        console.log(`[PRO VALIDATION] Adjusted from ${originalPrediction} to ${finalPrediction} (Reason: ${validatedPrediction.reason})`);
      }

      if (shouldReversePrediction(currentPhien, confidence)) {
        // Reverse the prediction
        if (originalPrediction === 'tai') {
          finalPrediction = 'xiu';
        } else if (originalPrediction === 'xiu') {
          finalPrediction = 'tai';
        }
      }

      duDoanEl.classList.remove('color-tai', 'color-xiu');
      let duDoanText = '';
      if (finalPrediction === 'tai' || finalPrediction === 'Tài') {
        duDoanText = 'Tài';
        duDoanEl.classList.add('color-tai');
      } else if (finalPrediction === 'xiu' || finalPrediction === 'Xỉu') {
        duDoanText = 'Xỉu';
        duDoanEl.classList.add('color-xiu');
      } else {
        duDoanText = String(finalPrediction ?? '...');
      }
      duDoanEl.textContent = duDoanText;

      tiLeEl.textContent = data.ti_le_thang ?? '...';

      // Update professional features
      updateProfessionalFeatures(confidence);

      // Play notification sound for new prediction
      playNotificationSound();

      // Speak prediction with voice
      speakPrediction(finalPrediction, confidence);

      // Show desktop notification for new prediction
      showDesktopNotification(currentPhien, finalPrediction, confidence);

      // Update bet amount if anti-greed is enabled
      if (antiGreed && userCapital > 0) {
        updateBetInfo();
      }

      // Update stats and windows
      updateStats();
      updateStatisticsWindow();
      updateTrendsWindow();
      updateAlertsWindow(data);
    }

    // Update professional UI features
    function updateProfessionalFeatures(confidence) {
      // Update timestamp
      const timestampEl = document.getElementById('update-timestamp');
      const lastUpdateEl = document.getElementById('last-update-time');
      if (timestampEl && lastUpdateEl) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        timestampEl.textContent = timeStr;
        lastUpdateEl.style.display = 'block';
      }

      // Update confidence bar
      const confidenceBar = document.getElementById('confidence-bar');
      const confidenceFill = document.getElementById('confidence-fill');
      if (confidenceBar && confidenceFill) {
        confidenceBar.style.display = 'block';
        setTimeout(() => {
          confidenceFill.style.width = confidence + '%';
        }, 100);
      }

      // Update connection status (green when connected)
      const connectionStatus = document.getElementById('connection-status');
      if (connectionStatus) {
        connectionStatus.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none" style="vertical-align: middle; color: #4CAF50;">
          <circle cx="12" cy="12" r="10"/>
        </svg>`;
      }
    }

    async function updateBetInfo() {
      try {
        const history = await fetchPredictionHistory();
        currentBetAmount = calculateBetAmount(userCapital, history);

        const betPercent = ((currentBetAmount / userCapital) * 100).toFixed(1);

        currentCapitalEl.textContent = formatMoney(userCapital);
        betAmountEl.textContent = formatMoney(currentBetAmount);
        betPercentEl.textContent = betPercent;

        // Update display in main widget
        const betPercentageSpan = betAmountDisplay.querySelector('.bet-percentage');
        if (betPercentageSpan) {
          betPercentageSpan.textContent = `${formatMoney(currentBetAmount)}đ (${betPercent}%)`;
        }
      } catch (err) {
        console.error('Error updating bet info:', err);
      }
    }

    // Kéo/thả bằng Pointer Events
    let dragging = false;
    let pointerId = null;
    let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;

    function isInsideControls(target) {
      const el = target instanceof Element ? target : target?.parentElement;
      return !!(el && el.closest('#widget-controls,[data-nodrag="1"],button,a,input,select,textarea'));
    }

    function clampToViewport(x, y) {
      const w = widgetWrapper.offsetWidth;
      const h = widgetWrapper.offsetHeight;
      const maxX = Math.max(0, window.innerWidth - w);
      const maxY = Math.max(0, window.innerHeight - h);
      return [Math.max(0, Math.min(x, maxX)), Math.max(0, Math.min(y, maxY))];
    }

    function onPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (isInsideControls(e.target)) return;

      // Don't start dragging if clicking on settings dropdown or its children
      if (e.target.closest('#settings-dropdown')) return;

      dragging = true;
      pointerId = e.pointerId;
      try { widgetWrapper.setPointerCapture(pointerId); } catch (_) {}

      widgetWrapper.classList.add('dragging');

      const rect = widgetWrapper.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;
      startX = e.clientX;
      startY = e.clientY;

      e.preventDefault();
      e.stopPropagation();
    }

    function onPointerMove(e) {
      if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      let newX = initialLeft + deltaX;
      let newY = initialTop + deltaY;

      [newX, newY] = clampToViewport(newX, newY);

      widgetWrapper.style.left = `${newX}px`;
      widgetWrapper.style.top = `${newY}px`;

      e.preventDefault();
      e.stopPropagation();
    }

    function onPointerUpOrCancel(e) {
      if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;

      dragging = false;
      widgetWrapper.classList.remove('dragging');
      try { widgetWrapper.releasePointerCapture(pointerId); } catch (_) {}
      pointerId = null;

      // FIXED: Restore pointer-events for all controls to ensure buttons work after drag
      const widgetControls = document.getElementById('widget-controls');
      const settingsDropdown = document.getElementById('settings-dropdown');
      if (widgetControls) widgetControls.style.pointerEvents = 'auto';
      if (settingsDropdown) settingsDropdown.style.pointerEvents = 'auto';

      const rect = widgetWrapper.getBoundingClientRect();
      GM_setValue('widget_x', Math.round(rect.left));
      GM_setValue('widget_y', Math.round(rect.top));

      e.preventDefault();
      e.stopPropagation();
    }

    widgetWrapper.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove, true);
    window.addEventListener('pointerup', onPointerUpOrCancel, true);
    window.addEventListener('pointercancel', onPointerUpOrCancel, true);

    window.addEventListener('resize', () => {
      const rect = widgetWrapper.getBoundingClientRect();
      const [x, y] = clampToViewport(rect.left, rect.top);
      widgetWrapper.style.left = `${x}px`;
      widgetWrapper.style.top = `${y}px`;
      GM_setValue('widget_x', Math.round(x));
      GM_setValue('widget_y', Math.round(y));
    });

    // Xoay bố cục
    function updateLayout() {
      if (isHorizontalLayout) {
        widgetWrapper.classList.remove('vertical-layout');
      } else {
        widgetWrapper.classList.add('vertical-layout');
      }
    }

    function toggleLayout() {
      isHorizontalLayout = !isHorizontalLayout;
      GM_setValue('widget_layout_horizontal', isHorizontalLayout);
      updateLayout();
    }

    btnRotate.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleLayout();
    });

    // Settings dropdown dragging
    let settingsDragging = false;
    let settingsPointerId = null;
    let settingsStartX = 0, settingsStartY = 0;
    let settingsInitialLeft = 0, settingsInitialTop = 0;

    const settingsHeader = document.getElementById('settings-dropdown-header');
    const settingsCloseBtn = document.getElementById('settings-close-btn');

    function positionSettingsNearButton() {
      const btnRect = btnSettings.getBoundingClientRect();
      const dropdownWidth = 320;
      const dropdownHeight = 500;

      let left = btnRect.right - dropdownWidth;
      let top = btnRect.bottom + 5;

      // Keep within viewport
      if (left < 10) left = 10;
      if (left + dropdownWidth > window.innerWidth - 10) {
        left = window.innerWidth - dropdownWidth - 10;
      }
      if (top + dropdownHeight > window.innerHeight - 10) {
        top = btnRect.top - dropdownHeight - 5;
      }
      if (top < 10) top = 10;

      settingsDropdown.style.left = `${left}px`;
      settingsDropdown.style.top = `${top}px`;
    }

    // Toggle settings dropdown
    btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const isShown = settingsDropdown.classList.contains('show');

      if (!isShown) {
        // Position before showing
        positionSettingsNearButton();
        // Force reflow to ensure positioning is applied before animation
        settingsDropdown.offsetHeight;
      }

      settingsDropdown.classList.toggle('show');
      console.log('Settings toggled:', !isShown ? 'opening' : 'closing');
    });

    // Close button
    if (settingsCloseBtn) {
      settingsCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        settingsDropdown.classList.remove('show');
      });
    }

    // Dragging settings
    function onSettingsPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest('button, input, select, textarea, .toggle-switch')) return;

      settingsDragging = true;
      settingsPointerId = e.pointerId;
      try { settingsDropdown.setPointerCapture(settingsPointerId); } catch (_) {}

      settingsDropdown.classList.add('dragging-settings');

      const rect = settingsDropdown.getBoundingClientRect();
      settingsInitialLeft = rect.left;
      settingsInitialTop = rect.top;
      settingsStartX = e.clientX;
      settingsStartY = e.clientY;

      e.preventDefault();
      e.stopPropagation();
    }

    function onSettingsPointerMove(e) {
      if (!settingsDragging || (settingsPointerId !== null && e.pointerId !== settingsPointerId)) return;

      const deltaX = e.clientX - settingsStartX;
      const deltaY = e.clientY - settingsStartY;

      let newX = settingsInitialLeft + deltaX;
      let newY = settingsInitialTop + deltaY;

      // Clamp to viewport
      const w = settingsDropdown.offsetWidth;
      const h = settingsDropdown.offsetHeight;
      newX = Math.max(0, Math.min(newX, window.innerWidth - w));
      newY = Math.max(0, Math.min(newY, window.innerHeight - h));

      settingsDropdown.style.left = `${newX}px`;
      settingsDropdown.style.top = `${newY}px`;

      e.preventDefault();
      e.stopPropagation();
    }

    function onSettingsPointerUp(e) {
      if (!settingsDragging || (settingsPointerId !== null && e.pointerId !== settingsPointerId)) return;

      settingsDragging = false;
      settingsDropdown.classList.remove('dragging-settings');
      try { settingsDropdown.releasePointerCapture(settingsPointerId); } catch (_) {}
      settingsPointerId = null;

      // FIXED: Restore pointer-events for controls after settings drag
      const widgetControls = document.getElementById('widget-controls');
      if (widgetControls) widgetControls.style.pointerEvents = 'auto';
      settingsDropdown.style.pointerEvents = 'auto';

      e.preventDefault();
      e.stopPropagation();
    }

    if (settingsHeader) {
      settingsHeader.addEventListener('pointerdown', onSettingsPointerDown, true);
    }
    settingsDropdown.addEventListener('pointerdown', onSettingsPointerDown, true);
    window.addEventListener('pointermove', onSettingsPointerMove, true);
    window.addEventListener('pointerup', onSettingsPointerUp, true);
    window.addEventListener('pointercancel', onSettingsPointerUp, true);

    // Close dropdown when clicking outside
    const handleOutsideClick = (e) => {
      // Don't close if clicking inside settings or the button itself
      if (settingsDropdown.contains(e.target) || btnSettings.contains(e.target)) {
        return;
      }

      if (settingsDropdown.classList.contains('show')) {
        settingsDropdown.classList.remove('show');
      }
    };

    // Use capture phase to ensure we catch the event
    document.addEventListener('click', handleOutsideClick, false);

    // Reverse algorithm toggle
    if (toggleReverse) {
      toggleReverse.addEventListener('click', () => {
        reverseAlgorithm = !reverseAlgorithm;
        GM_setValue('reverse_algorithm', reverseAlgorithm);
        toggleReverse.classList.toggle('active');
        console.log('Reverse algorithm:', reverseAlgorithm ? 'enabled' : 'disabled');
      });
    }

    // Anti-greed toggle
    if (toggleAntiGreed) {
      toggleAntiGreed.addEventListener('click', () => {
        antiGreed = !antiGreed;
        GM_setValue('anti_greed', antiGreed);
        toggleAntiGreed.classList.toggle('active');

        if (antiGreed) {
          capitalInputContainer.style.display = 'block';
          if (userCapital > 0) {
            betInfo.style.display = 'block';
            betAmountDisplay.style.display = 'block';
            updateBetInfo();
          }
        } else {
          capitalInputContainer.style.display = 'none';
          betInfo.style.display = 'none';
          betAmountDisplay.style.display = 'none';
        }
        console.log('Anti-greed:', antiGreed ? 'enabled' : 'disabled');
      });
    }

    // Save capital
    saveCapitalBtn.addEventListener('click', () => {
      const capital = parseInt(capitalInput.value);
      if (capital && capital >= 1000) {
        userCapital = capital;
        GM_setValue('user_capital', userCapital);
        betInfo.style.display = 'block';
        betAmountDisplay.style.display = 'block';
        updateBetInfo();
      } else {
        alert('Vui lòng nhập số vốn tối thiểu 1,000 VNĐ');
      }
    });

    // Sound toggle
    if (toggleSound) {
      toggleSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        GM_setValue('sound_enabled', soundEnabled);
        toggleSound.classList.toggle('active');

        // Test sound when enabled
        if (soundEnabled) {
          playNotificationSound();
        }
        console.log('Sound:', soundEnabled ? 'enabled' : 'disabled');
      });
    }

    // Desktop notification toggle
    if (toggleNotification) {
      toggleNotification.addEventListener('click', async () => {
        if (!('Notification' in window)) {
          alert('Trình duyệt của bạn không hỗ trợ thông báo desktop');
          return;
        }

        if (!toggleNotification.classList.contains('active')) {
          // Request permission
          const permission = await Notification.requestPermission();
          if (permission === 'granted') {
            notificationEnabled = true;
            GM_setValue('notification_enabled', true);
            toggleNotification.classList.add('active');

            // Show test notification
            showDesktopNotification('TEST', 'tai', 75);
            console.log('Notifications enabled');
          } else {
            alert('Bạn cần cấp quyền thông báo trong trình duyệt');
          }
        } else {
          // Disable notifications
          notificationEnabled = false;
          GM_setValue('notification_enabled', false);
          toggleNotification.classList.remove('active');
          console.log('Notifications disabled');
        }
      });
    }

    // Pattern detection toggle - using already declared variable from initialization
    if (togglePattern) {
      togglePattern.addEventListener('click', () => {
        patternDetection = !patternDetection;
        GM_setValue('pattern_detection', patternDetection);
        togglePattern.classList.toggle('active');
        updateStats();
        console.log('Pattern detection:', patternDetection ? 'enabled' : 'disabled');
      });
    }

    // Dark mode toggle - using already declared variable from initialization
    if (toggleDark) {
      toggleDark.addEventListener('click', () => {
        darkMode = !darkMode;
        GM_setValue('dark_mode', darkMode);
        toggleDark.classList.toggle('active');
        document.body.classList.toggle('dark-mode');
        console.log('Dark mode:', darkMode ? 'enabled' : 'disabled');
      });
    }

    // Fast mode toggle - using already declared variable from initialization
    if (toggleFast) {
      toggleFast.addEventListener('click', () => {
        fastMode = !fastMode;
        GM_setValue('fast_mode', fastMode);
        toggleFast.classList.toggle('active');

        // Update interval
        const newInterval = fastMode ? 1.5 : refreshInterval;
        if (updateIntervalId) {
          clearInterval(updateIntervalId);
        }
        updateIntervalId = setInterval(updateData, newInterval * 1000);

        // Show/hide fast mode indicator
        let fastIndicator = document.getElementById('fast-mode-indicator');
        if (fastMode && !fastIndicator) {
          fastIndicator = document.createElement('div');
          fastIndicator.id = 'fast-mode-indicator';
          fastIndicator.className = 'fast-mode-indicator';
          fastIndicator.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle;"><path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="currentColor"/></svg> FAST';
          widgetWrapper.appendChild(fastIndicator);
        } else if (!fastMode && fastIndicator) {
          fastIndicator.remove();
        }
        console.log('Fast mode:', fastMode ? 'enabled' : 'disabled');
      });
    }

    // Voice toggle - using already declared variable from initialization
    if (toggleVoice) {
      toggleVoice.addEventListener('click', () => {
        voiceEnabled = !voiceEnabled;
        GM_setValue('voice_enabled', voiceEnabled);
        toggleVoice.classList.toggle('active');

        if (voiceEnabled && 'speechSynthesis' in window) {
          const testUtterance = new SpeechSynthesisUtterance('Giọng nói đã được bật');
          testUtterance.lang = 'vi-VN';
          speechSynthesis.speak(testUtterance);
        }
        console.log('Voice:', voiceEnabled ? 'enabled' : 'disabled');
      });
    }

    // AI Mode toggle - FIXED: Added missing event listener
    const toggleAiMode = document.getElementById('toggle-ai-mode');
    let aiModeEnabled = GM_getValue('ai_mode_enabled', false);
    if (toggleAiMode) {
      if (aiModeEnabled) {
        toggleAiMode.classList.add('active');
      }
      toggleAiMode.addEventListener('click', () => {
        aiModeEnabled = !aiModeEnabled;
        GM_setValue('ai_mode_enabled', aiModeEnabled);
        toggleAiMode.classList.toggle('active');
        console.log('AI Mode:', aiModeEnabled ? 'enabled' : 'disabled');
      });
    }

    // Auto-copy toggle - FIXED: Added missing event listener
    const toggleAutoCopy = document.getElementById('toggle-auto-copy');
    let autoCopyEnabled = GM_getValue('auto_copy_enabled', false);
    if (toggleAutoCopy) {
      if (autoCopyEnabled) {
        toggleAutoCopy.classList.add('active');
      }
      toggleAutoCopy.addEventListener('click', () => {
        autoCopyEnabled = !autoCopyEnabled;
        GM_setValue('auto_copy_enabled', autoCopyEnabled);
        toggleAutoCopy.classList.toggle('active');
        console.log('Auto-copy:', autoCopyEnabled ? 'enabled' : 'disabled');
      });
    }

    // Advanced Sound toggle - FIXED: Added missing event listener
    const toggleAdvancedSound = document.getElementById('toggle-advanced-sound');
    let advancedSoundEnabled = GM_getValue('advanced_sound_enabled', false);
    if (toggleAdvancedSound) {
      if (advancedSoundEnabled) {
        toggleAdvancedSound.classList.add('active');
      }
      toggleAdvancedSound.addEventListener('click', () => {
        advancedSoundEnabled = !advancedSoundEnabled;
        GM_setValue('advanced_sound_enabled', advancedSoundEnabled);
        toggleAdvancedSound.classList.toggle('active');
        console.log('Advanced Sound:', advancedSoundEnabled ? 'enabled' : 'disabled');
      });
    }

    // Learn from Failures toggle - FIXED: Added missing event listener
    const toggleLearnFailures = document.getElementById('toggle-learn-failures');
    let learnFailuresEnabled = GM_getValue('learn_failures_enabled', false);
    if (toggleLearnFailures) {
      if (learnFailuresEnabled) {
        toggleLearnFailures.classList.add('active');
      }
      toggleLearnFailures.addEventListener('click', () => {
        learnFailuresEnabled = !learnFailuresEnabled;
        GM_setValue('learn_failures_enabled', learnFailuresEnabled);
        toggleLearnFailures.classList.toggle('active');
        console.log('Learn from Failures:', learnFailuresEnabled ? 'enabled' : 'disabled');
      });
    }

    // Auto-calc toggle - FIXED: Added missing event listener
    const toggleAutoCalc = document.getElementById('toggle-auto-calc');
    let autoCalcEnabled = GM_getValue('auto_calc_enabled', false);
    if (toggleAutoCalc) {
      if (autoCalcEnabled) {
        toggleAutoCalc.classList.add('active');
      }
      toggleAutoCalc.addEventListener('click', () => {
        autoCalcEnabled = !autoCalcEnabled;
        GM_setValue('auto_calc_enabled', autoCalcEnabled);
        toggleAutoCalc.classList.toggle('active');
        console.log('Auto-calc:', autoCalcEnabled ? 'enabled' : 'disabled');
      });
    }

    // Profit target
    const profitTargetInput = document.getElementById('profit-target-input');
    const saveProfitTargetBtn = document.getElementById('save-profit-target-btn');
    const profitTracker = document.getElementById('profit-tracker');
    const currentProfitDisplay = document.getElementById('current-profit-display');
    const profitTargetDisplay = document.getElementById('profit-target-display');
    const profitProgress = document.getElementById('profit-progress');

    if (profitTarget > 0) {
      profitTargetInput.value = profitTarget;
      profitTracker.style.display = 'block';
      updateProfitDisplay();
    }

    function updateProfitDisplay() {
      if (currentProfitDisplay) {
        currentProfitDisplay.textContent = formatMoney(currentProfit) + 'đ';
      }
      if (profitTargetDisplay) {
        profitTargetDisplay.textContent = formatMoney(profitTarget) + 'đ';
      }
      if (profitProgress) {
        const progress = profitTarget > 0 ? ((currentProfit / profitTarget) * 100).toFixed(1) : 0;
        profitProgress.textContent = progress + '%';
      }

      if (profitTracker) {
        if (currentProfit >= 0) {
          profitTracker.classList.remove('negative');
        } else {
          profitTracker.classList.add('negative');
        }
      }

      // Alert when target reached
      if (profitTarget > 0 && currentProfit >= profitTarget) {
        if (confirm(`ĐẠT MỤC TIÊU! Lợi nhuận: ${formatMoney(currentProfit)}đ\nBạn có muốn dừng lại không?`)) {
          if (updateIntervalId) {
            clearInterval(updateIntervalId);
            alert('Đã dừng tool. Refresh trang để tiếp tục.');
          }
        }
      }
    }

    saveProfitTargetBtn.addEventListener('click', () => {
      const target = parseInt(profitTargetInput.value);
      if (target && target > 0) {
        profitTarget = target;
        GM_setValue('profit_target', profitTarget);
        profitTracker.style.display = 'block';
        updateProfitDisplay();
        alert(`Đã đặt mục tiêu: ${formatMoney(profitTarget)}đ`);
      } else {
        alert('Vui lòng nhập mục tiêu hợp lệ');
      }
    });

    // NEW: Stop loss handler
    const stopLossInput = document.getElementById('stop-loss-input');
    const saveStopLossBtn = document.getElementById('save-stop-loss-btn');
    const stopLossInfo = document.getElementById('stop-loss-info');
    const stopLossLimitDisplay = document.getElementById('stop-loss-limit');
    const currentLossDisplay = document.getElementById('current-loss');

    if (saveStopLossBtn) {
      saveStopLossBtn.addEventListener('click', () => {
        const limit = parseInt(stopLossInput.value);
        if (limit && limit > 0) {
          stopLossLimit = limit;
          GM_setValue('stop_loss_limit', stopLossLimit);
          if (stopLossInfo) stopLossInfo.style.display = 'block';
          if (stopLossLimitDisplay) stopLossLimitDisplay.textContent = formatMoney(stopLossLimit) + 'đ';
          alert(`Đã đặt giới hạn stop loss: ${formatMoney(stopLossLimit)}đ`);
        } else {
          alert('Vui lòng nhập giới hạn hợp lệ');
        }
      });
    }

    // NEW: Bet strategy handler
    const betStrategySelect = document.getElementById('bet-strategy-select');
    if (betStrategySelect) {
      betStrategySelect.value = betStrategy;
      betStrategySelect.addEventListener('change', (e) => {
        betStrategy = e.target.value;
        GM_setValue('bet_strategy', betStrategy);
        console.log('Bet strategy changed to:', betStrategy);
      });
    }

    // NEW: Min confidence handler
    const minConfidenceInput = document.getElementById('min-confidence-input');
    const saveMinConfidenceBtn = document.getElementById('save-min-confidence-btn');
    if (minConfidenceInput) minConfidenceInput.value = minConfidence;
    if (saveMinConfidenceBtn) {
      saveMinConfidenceBtn.addEventListener('click', () => {
        const conf = parseInt(minConfidenceInput.value);
        if (conf && conf >= 50 && conf <= 100) {
          minConfidence = conf;
          GM_setValue('min_confidence', minConfidence);
          alert(`Đã lưu ngưỡng độ tin cậy: ${minConfidence}%`);
        } else {
          alert('Vui lòng nhập giá trị từ 50-100');
        }
      });
    }

    // NEW: Analyze trends button
    const analyzeTrendsBtn = document.getElementById('analyze-trends-btn');
    const trendAnalysisResult = document.getElementById('trend-analysis-result');
    const trendAnalysisContent = document.getElementById('trend-analysis-content');
    if (analyzeTrendsBtn) {
      analyzeTrendsBtn.addEventListener('click', () => {
        if (predictionHistory.length === 0) {
          alert('Chưa có dữ liệu để phân tích');
          return;
        }
        const stats = calculateStats(predictionHistory);
        const pattern = detectPattern(predictionHistory);
        const hotstreak = detectHotstreak(predictionHistory);

        let analysis = '<div style="line-height:1.8;">';
        analysis += `<div><strong>Tỉ lệ thắng:</strong> ${stats.winRate}%</div>`;
        analysis += `<div><strong>Chuỗi thắng hiện tại:</strong> ${stats.currentWinStreak}</div>`;
        analysis += `<div><strong>Chuỗi thua hiện tại:</strong> ${stats.currentLossStreak}</div>`;
        if (pattern) {
          const typeText = pattern.type === 'tai' ? 'Tài' : 'Xỉu';
          analysis += `<div style="color:#FF9800;"><strong>Pattern:</strong> ${pattern.count} ván ${typeText} liên tiếp</div>`;
        }
        if (hotstreak) {
          const typeText = hotstreak.type === 'win' ? 'thắng' : 'thua';
          analysis += `<div style="color:${hotstreak.type === 'win' ? '#4CAF50' : '#f44336'};"><strong>Hotstreak:</strong> ${hotstreak.count} ván ${typeText} liên tiếp!</div>`;
        }
        analysis += '</div>';

        if (trendAnalysisContent) trendAnalysisContent.innerHTML = analysis;
        if (trendAnalysisResult) trendAnalysisResult.style.display = 'block';
      });
    }

    // NEW: Theme customization handlers
    const primaryColorInput = document.getElementById('primary-color-input');
    const secondaryColorInput = document.getElementById('secondary-color-input');
    const gifSizeInput = document.getElementById('gif-size-input');
    const applyThemeBtn = document.getElementById('apply-theme-btn');
    const resetThemeBtn = document.getElementById('reset-theme-btn');

    if (primaryColorInput) primaryColorInput.value = primaryColor;
    if (secondaryColorInput) secondaryColorInput.value = secondaryColor;

    if (applyThemeBtn) {
      applyThemeBtn.addEventListener('click', () => {
        primaryColor = primaryColorInput.value;
        secondaryColor = secondaryColorInput.value;
        gifSize = parseInt(gifSizeInput.value);

        GM_setValue('primary_color', primaryColor);
        GM_setValue('secondary_color', secondaryColor);
        GM_setValue('gif_size', gifSize);

        const speakerGif = document.getElementById('widget-speaker-gif');
        if (speakerGif) {
          speakerGif.style.width = gifSize + 'px';
        }

        const style = document.createElement('style');
        style.textContent = `
          #settings-dropdown, .draggable-window {
            background: linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%) !important;
          }
        `;
        document.head.appendChild(style);

        alert('Đã áp dụng giao diện mới!');
      });
    }

    if (resetThemeBtn) {
      resetThemeBtn.addEventListener('click', () => {
        primaryColor = '#667eea';
        secondaryColor = '#764ba2';
        gifSize = 120;
        animationsEnabled = true;

        GM_setValue('primary_color', primaryColor);
        GM_setValue('secondary_color', secondaryColor);
        GM_setValue('gif_size', gifSize);
        GM_setValue('animations_enabled', animationsEnabled);

        if (primaryColorInput) primaryColorInput.value = primaryColor;
        if (secondaryColorInput) secondaryColorInput.value = secondaryColor;
        if (gifSizeInput) gifSizeInput.value = gifSize;
        if (gifSizeDisplay) gifSizeDisplay.textContent = gifSize;
        if (toggleAnimations) toggleAnimations.classList.add('active');

        location.reload();
      });
    }

    // Export stats
    const exportStatsBtn = document.getElementById('export-stats-btn');
    exportStatsBtn.addEventListener('click', () => {
      exportReport();
      alert('Đã xuất báo cáo thành công!');
    });

    // Save refresh interval
    saveIntervalBtn.addEventListener('click', () => {
      const newInterval = parseInt(refreshIntervalInput.value);
      if (newInterval && newInterval >= 1 && newInterval <= 60) {
        refreshInterval = newInterval;
        GM_setValue('refresh_interval', refreshInterval);

        // Restart the update interval (unless in fast mode)
        if (!fastMode) {
          if (updateIntervalId) {
            clearInterval(updateIntervalId);
          }
          updateIntervalId = setInterval(updateData, refreshInterval * 1000);
        }

        alert(`Đã lưu! Cập nhật mỗi ${refreshInterval} giây`);
      } else {
        alert('Vui lòng nhập giá trị từ 1 đến 60 giây');
      }
    });

    // NEW: Animations toggle
    const toggleAnimations = document.getElementById('toggle-animations');
    if (toggleAnimations) {
      if (animationsEnabled) toggleAnimations.classList.add('active');
      toggleAnimations.addEventListener('click', () => {
        animationsEnabled = !animationsEnabled;
        GM_setValue('animations_enabled', animationsEnabled);
        toggleAnimations.classList.toggle('active');
        document.body.style.setProperty('--animation-state', animationsEnabled ? 'running' : 'paused');
      });
    }

    // NEW: GIF size slider
    const gifSizeSlider = document.getElementById('gif-size-slider');
    const gifSizeDisplay = document.getElementById('gif-size-display');
    if (gifSizeSlider && gifSizeDisplay) {
      gifSizeSlider.value = gifSize;
      gifSizeDisplay.textContent = gifSize;

      gifSizeSlider.addEventListener('input', (e) => {
        const newSize = parseInt(e.target.value);
        gifSizeDisplay.textContent = newSize;
        gifSize = newSize;
        GM_setValue('gif_size', gifSize);

        // Apply to widget GIF
        const widgetGif = document.getElementById('widget-speaker-gif');
        if (widgetGif) {
          widgetGif.style.width = gifSize + 'px';
          widgetGif.style.height = 'auto';
        }
      });
    }

    // NEW: Color customization
    const primaryColorPicker = document.getElementById('primary-color-picker');
    const secondaryColorPicker = document.getElementById('secondary-color-picker');
    const saveColorsBtn = document.getElementById('save-colors-btn');

    if (primaryColorPicker && secondaryColorPicker && saveColorsBtn) {
      primaryColorPicker.value = primaryColor;
      secondaryColorPicker.value = secondaryColor;

      saveColorsBtn.addEventListener('click', () => {
        primaryColor = primaryColorPicker.value;
        secondaryColor = secondaryColorPicker.value;

        GM_setValue('primary_color', primaryColor);
        GM_setValue('secondary_color', secondaryColor);

        // Apply colors to UI elements
        document.querySelectorAll('#settings-dropdown, .draggable-window').forEach(el => {
          el.style.background = `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`;
        });

        alert('Đã áp dụng màu mới! Tải lại trang để thấy đầy đủ hiệu ứng.');
      });
    }

    // NEW: Advanced settings button
    const advancedSettingsBtn = document.getElementById('advanced-settings-btn');
    if (advancedSettingsBtn) {
      advancedSettingsBtn.addEventListener('click', () => {
        alert('Tính năng cài đặt nâng cao đang được phát triển!\n\nSẽ có trong phiên bản tiếp theo:\n- Tùy chỉnh thuật toán AI\n- Cấu hình webhook\n- Xuất/Nhập cài đặt\n- Và nhiều hơn nữa...');
      });
    }

    // Reset settings
    resetSettingsBtn.addEventListener('click', () => {
      const choice = confirm('Bạn có chắc muốn reset tất cả cài đặt về mặc định không?');
      if (choice) {
        GM_setValue('reverse_algorithm', false);
        GM_setValue('anti_greed', false);
        GM_setValue('user_capital', 0);
        GM_setValue('sound_enabled', false);
        GM_setValue('notification_enabled', false);
        GM_setValue('refresh_interval', 3);
        alert('Đã reset cài đặt! Trang sẽ tự động reload.');
        location.reload();
      }
    });

    // Change key button
    changeKeyBtn.addEventListener('click', () => {
      const choice = confirm('Bạn có muốn đổi key không?');
      if (choice) {
        GM_setValue('user_api_key', '');
        GM_setValue('key_info', null);
        location.reload();
      }
    });

    // Khởi chạy
    updateLayout();
    updateData();
    const initialInterval = fastMode ? 1.5 : refreshInterval;
    updateIntervalId = setInterval(updateData, initialInterval * 1000);

    // Show fast mode indicator if enabled
    if (fastMode) {
      const fastIndicator = document.createElement('div');
      fastIndicator.id = 'fast-mode-indicator';
      fastIndicator.className = 'fast-mode-indicator';
      fastIndicator.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="vertical-align: middle;"><path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="currentColor"/></svg> FAST';
      widgetWrapper.appendChild(fastIndicator);
    }

    const rect0 = widgetWrapper.getBoundingClientRect();
    const [x0, y0] = clampToViewport(rect0.left, rect0.top);
    widgetWrapper.style.left = `${x0}px`;
    widgetWrapper.style.top = `${y0}px`;
  }

  // Bắt đầu kiểm tra key
  checkSavedKey();
})();
