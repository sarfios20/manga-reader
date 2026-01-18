const express = require('express');
const path = require('path');
const config = require('./config');
const apiRoutes = require('./routes/api');
const imageRoutes = require('./routes/images');

const app = express();

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// API routes
app.use('/api', apiRoutes);

// Image serving routes
app.use('/images', imageRoutes);

// SPA fallback - serve index.html for all other routes
app.use((req, res, next) => {
  // Only serve index.html for non-API and non-image routes
  if (!req.path.startsWith('/api') && !req.path.startsWith('/images')) {
    res.sendFile(path.join(__dirname, '../public/index.html'));
  } else {
    next();
  }
});

// Start server
app.listen(config.port, () => {
  console.log(`Manga Reader running at http://localhost:${config.port}`);
  console.log(`Manga library path: ${config.mangaRoot}`);
});
