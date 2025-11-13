const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');

// Polyfill fetch unconditionally for compatibility
globalThis.fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(compression());
app.use(express.json());
app.use(cors());

// Configure helmet with relaxed CSP for iframe and external resources
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: false
}));

// Serve static files
app.use(express.static('public'));

// API Proxy Routes to avoid CORS issues
app.get('/api/sunwin/prediction', async (req, res) => {
  try {
    const response = await fetch('https://tool-tx-789.onrender.com/api/sunwin/prediction');
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error fetching prediction:', error);
    res.status(500).json({ error: 'Failed to fetch prediction' });
  }
});

app.get('/api/sunwin/prediction-history', async (req, res) => {
  try {
    const response = await fetch('https://tool-tx-789.onrender.com/api/sunwin/prediction-history');
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error fetching prediction history:', error);
    res.status(500).json({ error: 'Failed to fetch prediction history' });
  }
});

app.post('/api/validate', async (req, res) => {
  try {
    const response = await fetch('https://api-key-sdhd.onrender.com/api/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error validating key:', error);
    res.status(500).json({ error: 'Failed to validate key' });
  }
});

// Serve main app
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Access the app at http://localhost:${PORT}`);
});
