# Cu-Tools - Sunwin Prediction System

## Overview

Cu-Tools is a web-based prediction application for the Sunwin gaming platform. The system embeds the Sunwin website in an iframe and overlays a prediction widget that provides real-time betting recommendations based on external API predictions, pattern analysis, and configurable algorithms. The application features authentication, customizable prediction strategies, audio notifications, and comprehensive betting management tools.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

**November 14, 2025 - Enhanced Pattern Analysis & UI Updates**
1. **UI Improvements**:
   - Removed ✔️✖️ icons from prediction display for cleaner interface
   - Updated timing: old results held for 14 seconds (previously 10s)
   - Analysis phase randomized between 15-20 seconds (previously 15-18s)

2. **Advanced Pattern Detection Algorithm**:
   - Implemented sophisticated pattern analysis based on Sunwin Tài Xỉu strategies
   - Pattern types detected:
     - **Cầu bệt (Streak)**: 3+ consecutive same results
     - **Cầu 1-1 (Alternating)**: Tai-Xiu-Tai-Xiu pattern
     - **Cầu 2-2 (Double)**: Tai-Tai-Xiu-Xiu pattern
   - API accuracy tracking from last 10 sessions
   
3. **Smart Prediction Logic**:
   - If API is reliable (≥70% accuracy + ≥75% confidence): Follow API
   - If strong pattern detected + API uncertain: Override with pattern prediction
   - If API accuracy low (<40%) + low confidence: Reverse prediction
   - Dynamic confidence adjustment based on historical accuracy
   
4. **Technical Improvements**:
   - Fixed data ordering bug: history array properly reversed for accurate analysis
   - Added debug logging for pattern detection verification
   - Enhanced prediction engine with multi-layered decision making

## System Architecture

### Frontend Architecture

**Single-Page Application with Modular JavaScript**
- Built using vanilla JavaScript with a module-based architecture
- No frontend framework dependencies (React, Vue, etc.)
- Modules are loaded sequentially via script tags in index.html
- Global namespace pattern: each module exposes itself via `window.ModuleName`

**Iframe-Based Integration**
- Primary content: Embedded Sunwin website (web.sunwin.club) in full-screen iframe
- Overlay system: Prediction widget and UI components rendered on top using high z-index layers
- Pointer events management: Overlay container blocks events by default, individual elements enable them selectively

**Module Structure**
- `storage.js`: LocalStorage wrapper (replaces Tampermonkey GM_getValue/GM_setValue)
- `api-client.js`: Fetch-based API communication
- `audio-manager.js`: Sound notification system
- `notification-service.js`: Browser notification API wrapper
- `utils.js`: Common utilities (formatting, sound generation)
- `pattern-engine.js`: Advanced pattern analysis algorithms with Tài Xỉu strategies (streak, alternating, double patterns)
- `reverse-logic.js`: Probabilistic prediction reversal logic
- `money-manager.js`: Bet sizing calculations based on capital
- `auth-modal.js`: Key authentication UI
- `prediction-widget.js`: Main draggable prediction display widget with integrated pattern analysis
- `windows.js`: Placeholder for future window management
- `music-player.js`: Background music player
- `app.js`: Application bootstrap and service initialization

**State Management**
- All state persisted to localStorage via StorageService
- Key settings: API key, layout preferences, algorithm toggles, capital amounts, audio/notification preferences
- No centralized state manager - each module manages its own state

**UI/UX Design Decisions**
- Dark theme with transparency effects for overlay widgets
- Draggable widget interface for user positioning
- Real-time updates via polling (configurable intervals)
- Visual feedback: confidence bars, blinking text, GIF animations
- Responsive design considerations for overlay positioning

### Backend Architecture

**Express.js API Server**
- Minimal REST API built with Express 5.x
- Serves static frontend files from `/public` directory
- Implements CORS proxy pattern to avoid browser CORS restrictions

**API Proxy Routes**
- `/api/sunwin/prediction` - Proxies to external prediction API
- `/api/sunwin/prediction-history` - Proxies to external history API
- Purpose: Circumvent CORS issues when frontend calls third-party APIs directly

**Middleware Stack**
- `compression`: Gzip compression for responses
- `express.json()`: JSON body parsing
- `cors()`: Permissive CORS headers
- `helmet`: Security headers (CSP disabled for iframe compatibility)
- `express.static`: Static file serving

**Security Considerations**
- Helmet configured with disabled CSP to allow iframe embedding and external resources
- CORS enabled for all origins (development-friendly, should be restricted in production)
- No authentication on backend routes (relies on external API key validation)
- Cross-origin policies relaxed for iframe functionality

**Server Configuration**
- Port: Environment variable `PORT` with fallback to 5000
- Fetch polyfill: node-fetch added to global scope for compatibility
- Static assets served from `public/` directory

### Data Storage Solutions

**Client-Side Storage (LocalStorage)**
- All user preferences and settings stored in browser localStorage
- No server-side database implemented
- Storage keys include:
  - `user_api_key`: Authentication key
  - `key_info`: Validated key information
  - `reverse_algorithm`, `anti_greed`, `sound_enabled`, etc.: Feature toggles
  - `user_capital`, `profit_target`: Betting management values
  - `widget_layout_horizontal`, `dark_mode`, `fast_mode`: UI preferences

**No Backend Persistence**
- Server is stateless - no database connections
- All data flows through external APIs (no local data storage)
- Session management handled entirely client-side

**Prediction History Management**
- Fetched from external API on demand
- Cached in JavaScript runtime memory during session
- Used for pattern analysis algorithms
- Not persisted locally beyond session

### External Dependencies

**Third-Party APIs**
1. **Prediction API** (`tool-tx-789.onrender.com`)
   - Primary endpoint: `/api/sunwin/prediction` - Current prediction data
   - History endpoint: `/api/sunwin/prediction-history` - Historical predictions
   - Provides: Session number (phien), prediction (tai/xiu), confidence percentage, results
   - Integration: Proxied through Express backend to avoid CORS

2. **Key Validation API** (`api-key-sdhd.onrender.com`)
   - Endpoint: `/api/validate` (POST)
   - Purpose: User authentication via API key
   - Frontend calls directly (not proxied)

**External Content**
- **Sunwin Gaming Platform** (`web.sunwin.club`)
  - Embedded via iframe as primary content
  - No direct API integration - users interact through iframe
  
- **Media Resources**
  - GIF animations from giphy.com (widget speaker animation)
  - Background music from catbox.moe (music player playlist)
  - Icons from onlinesbi.in.net

**NPM Dependencies**
- `express` (v5.1.0): Web server framework
- `cors` (v2.8.5): CORS middleware
- `helmet` (v8.1.0): Security headers middleware
- `compression` (v1.8.1): Response compression
- `node-fetch` (v2.7.0): Fetch API polyfill for Node.js
- `@types/node` (v22.13.11): TypeScript type definitions

**Browser APIs**
- Web Audio API: Sound generation for notifications
- Notifications API: Browser push notifications
- LocalStorage API: Client-side data persistence
- Fetch API: HTTP requests from frontend

**Migration Notes**
- Application originally designed as Tampermonkey userscript (evident from `update v3.5.user.js`)
- Converted to standalone web application
- GM_* functions replaced with LocalStorage equivalents
- XHR requests replaced with Fetch API