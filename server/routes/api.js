const express = require('express');
const mangaService = require('../services/mangaService');

const router = express.Router();

/**
 * GET /api/library
 * Returns all manga series in the library
 */
router.get('/library', async (req, res) => {
  try {
    const library = await mangaService.getLibrary();
    res.json(library);
  } catch (error) {
    console.error('Error fetching library:', error);
    res.status(500).json({ error: 'Failed to fetch library' });
  }
});

/**
 * GET /api/manga/:series/chapters
 * Returns all chapters for a manga series
 */
router.get('/manga/:series/chapters', async (req, res) => {
  try {
    const { series } = req.params;

    if (!await mangaService.seriesExists(series)) {
      return res.status(404).json({ error: 'Series not found' });
    }

    const chapters = await mangaService.getChaptersForSeries(series);
    res.json({
      series,
      chapters
    });
  } catch (error) {
    console.error('Error fetching chapters:', error);
    res.status(500).json({ error: 'Failed to fetch chapters' });
  }
});

/**
 * GET /api/manga/:series/chapters/:chapter
 * Returns chapter info with page list
 */
router.get('/manga/:series/chapters/:chapter', async (req, res) => {
  try {
    const { series, chapter } = req.params;

    if (!await mangaService.seriesExists(series)) {
      return res.status(404).json({ error: 'Series not found' });
    }

    if (!await mangaService.chapterExists(series, chapter)) {
      return res.status(404).json({ error: 'Chapter not found' });
    }

    const pages = await mangaService.getPagesForChapter(series, chapter);
    const allChapters = await mangaService.getChaptersForSeries(series);
    const currentIndex = allChapters.findIndex(c => c.name === chapter);

    res.json({
      series,
      chapter,
      pages,
      pageCount: pages.length,
      previousChapter: currentIndex > 0 ? allChapters[currentIndex - 1].name : null,
      nextChapter: currentIndex < allChapters.length - 1 ? allChapters[currentIndex + 1].name : null
    });
  } catch (error) {
    console.error('Error fetching chapter:', error);
    res.status(500).json({ error: 'Failed to fetch chapter' });
  }
});

module.exports = router;
