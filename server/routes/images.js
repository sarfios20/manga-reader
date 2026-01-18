const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const mangaService = require('../services/mangaService');

const router = express.Router();

/**
 * GET /images/:series/:chapter/:page
 * Serves manga page images
 */
router.get('/:series/:chapter/:page', async (req, res) => {
  try {
    const { series, chapter, page } = req.params;

    // Validate the request
    if (!await mangaService.seriesExists(series)) {
      return res.status(404).json({ error: 'Series not found' });
    }

    if (!await mangaService.chapterExists(series, chapter)) {
      return res.status(404).json({ error: 'Chapter not found' });
    }

    const imagePath = mangaService.getImagePath(series, chapter, page);

    // Check if file exists
    try {
      await fs.access(imagePath);
    } catch {
      return res.status(404).json({ error: 'Page not found' });
    }

    // Determine content type based on extension
    const ext = path.extname(page).toLowerCase();
    const contentTypes = {
      '.webp': 'image/webp',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif'
    };

    const contentType = contentTypes[ext] || 'application/octet-stream';

    // Set caching headers (cache for 1 day since manga images don't change)
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400'
    });

    res.sendFile(imagePath);
  } catch (error) {
    console.error('Error serving image:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

module.exports = router;
