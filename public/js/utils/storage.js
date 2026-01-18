/**
 * Storage utility for persisting reading progress
 */
const Storage = {
  KEYS: {
    PROGRESS: 'manga-reader-progress'
  },

  /**
   * Get all progress data
   */
  getProgress() {
    try {
      const data = localStorage.getItem(this.KEYS.PROGRESS);
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  },

  /**
   * Save progress data
   */
  saveProgress(data) {
    try {
      localStorage.setItem(this.KEYS.PROGRESS, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save progress:', e);
    }
  },

  /**
   * Get reading progress for a series
   */
  getSeriesProgress(series) {
    const progress = this.getProgress();
    return progress[series] || { lastChapter: null, chapters: {} };
  },

  /**
   * Get chapter progress
   */
  getChapterProgress(series, chapter) {
    const seriesProgress = this.getSeriesProgress(series);
    return seriesProgress.chapters[chapter] || {
      currentPage: 0,
      scrollPosition: 0,
      status: 'unread'
    };
  },

  /**
   * Update chapter progress
   */
  updateChapterProgress(series, chapter, updates) {
    const progress = this.getProgress();

    if (!progress[series]) {
      progress[series] = { lastChapter: null, chapters: {} };
    }

    progress[series].lastChapter = chapter;
    progress[series].chapters[chapter] = {
      ...this.getChapterProgress(series, chapter),
      ...updates
    };

    this.saveProgress(progress);
  },

  /**
   * Mark chapter as completed
   */
  markChapterCompleted(series, chapter) {
    this.updateChapterProgress(series, chapter, { status: 'completed' });
  },

  /**
   * Mark chapter as in progress
   */
  markChapterInProgress(series, chapter, currentPage, scrollPosition) {
    this.updateChapterProgress(series, chapter, {
      status: 'in-progress',
      currentPage,
      scrollPosition
    });
  },

  /**
   * Get chapter status
   */
  getChapterStatus(series, chapter) {
    return this.getChapterProgress(series, chapter).status;
  }
};
