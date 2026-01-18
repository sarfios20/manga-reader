const fs = require('fs').promises;
const path = require('path');
const config = require('../config');

/**
 * Natural sort comparator for strings containing numbers
 * Sorts: 1, 2, 10 instead of 1, 10, 2
 */
function naturalSort(a, b) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * Check if a file has a supported image extension
 */
function isImageFile(filename) {
  const ext = path.extname(filename).toLowerCase();
  return config.supportedImageExtensions.includes(ext);
}

/**
 * Get all manga series in the library
 */
async function getLibrary() {
  const entries = await fs.readdir(config.mangaRoot, { withFileTypes: true });
  const series = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const seriesPath = path.join(config.mangaRoot, entry.name);
      const chapters = await getChaptersForSeries(entry.name);

      // Get cover image (first page of first chapter)
      let coverPage = null;
      if (chapters.length > 0) {
        const firstChapter = chapters[0];
        const pages = await getPagesForChapter(entry.name, firstChapter.name);
        if (pages.length > 0) {
          coverPage = pages[0];
        }
      }

      series.push({
        name: entry.name,
        chapterCount: chapters.length,
        cover: coverPage ? {
          series: entry.name,
          chapter: chapters[0].name,
          page: coverPage
        } : null
      });
    }
  }

  return series.sort((a, b) => naturalSort(a.name, b.name));
}

/**
 * Get all chapters for a manga series
 */
async function getChaptersForSeries(seriesName) {
  const seriesPath = path.join(config.mangaRoot, seriesName);

  try {
    const entries = await fs.readdir(seriesPath, { withFileTypes: true });
    const chapters = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const chapterPath = path.join(seriesPath, entry.name);
        const pages = await getPagesForChapter(seriesName, entry.name);

        chapters.push({
          name: entry.name,
          pageCount: pages.length
        });
      }
    }

    return chapters.sort((a, b) => naturalSort(a.name, b.name));
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * Get all pages for a chapter
 */
async function getPagesForChapter(seriesName, chapterName) {
  const chapterPath = path.join(config.mangaRoot, seriesName, chapterName);

  try {
    const entries = await fs.readdir(chapterPath);
    const pages = entries.filter(isImageFile).sort(naturalSort);
    return pages;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * Get the full path to an image file
 */
function getImagePath(seriesName, chapterName, pageName) {
  return path.join(config.mangaRoot, seriesName, chapterName, pageName);
}

/**
 * Check if a series exists
 */
async function seriesExists(seriesName) {
  const seriesPath = path.join(config.mangaRoot, seriesName);
  try {
    const stat = await fs.stat(seriesPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Check if a chapter exists
 */
async function chapterExists(seriesName, chapterName) {
  const chapterPath = path.join(config.mangaRoot, seriesName, chapterName);
  try {
    const stat = await fs.stat(chapterPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

module.exports = {
  getLibrary,
  getChaptersForSeries,
  getPagesForChapter,
  getImagePath,
  seriesExists,
  chapterExists,
  naturalSort
};
