/**
 * Reader component - vertical scroll manga reader
 */
const Reader = {
  currentSeries: null,
  currentChapter: null,
  chapterData: null,
  observer: null,
  visiblePages: new Set(),
  saveProgressTimeout: null,

  /**
   * Render the reader view
   */
  async render(container, series, chapter) {
    this.currentSeries = series;
    this.currentChapter = chapter;
    this.visiblePages.clear();

    container.innerHTML = '<div class="loading">Loading chapter</div>';

    try {
      const response = await fetch(`/api/manga/${encodeURIComponent(series)}/chapters/${encodeURIComponent(chapter)}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Chapter not found');
        }
        throw new Error('Failed to fetch chapter');
      }

      this.chapterData = await response.json();

      if (this.chapterData.pages.length === 0) {
        container.innerHTML = `
          <div class="error">
            <div class="error-title">No pages found</div>
            <p>This chapter has no image files.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = this.renderReaderHtml();

      // Setup lazy loading
      this.setupLazyLoading(container);

      // Setup scroll tracking
      this.setupScrollTracking();

      // Restore scroll position if returning to chapter
      this.restoreScrollPosition();

      // Mark as in progress
      Storage.markChapterInProgress(series, chapter, 0, 0);

    } catch (error) {
      console.error('Error loading chapter:', error);
      container.innerHTML = `
        <div class="error">
          <div class="error-title">Failed to load chapter</div>
          <p>${error.message}</p>
        </div>
      `;
    }
  },

  /**
   * Render the reader HTML structure
   */
  renderReaderHtml() {
    const { series, chapter, pages, previousChapter, nextChapter } = this.chapterData;

    return `
      <div class="reader">
        <div class="reader-header">
          <div class="reader-title">${this.escapeHtml(chapter)}</div>
          <div class="reader-progress">
            <span id="currentPage">1</span> / ${pages.length}
          </div>
        </div>

        <div class="reader-pages" id="readerPages">
          ${pages.map((page, index) => this.renderPageContainer(series, chapter, page, index)).join('')}
        </div>

        <div class="chapter-nav">
          <button class="chapter-nav-btn" id="prevChapterBtn" ${!previousChapter ? 'disabled' : ''}>
            ← Previous Chapter
          </button>
          <button class="chapter-nav-btn" id="nextChapterBtn" ${!nextChapter ? 'disabled' : ''}>
            Next Chapter →
          </button>
        </div>
      </div>

      <div class="page-indicator" id="pageIndicator">
        Page <span id="indicatorPage">1</span> / ${pages.length}
      </div>
    `;
  },

  /**
   * Render a page container (image loaded lazily)
   */
  renderPageContainer(series, chapter, page, index) {
    const imageUrl = `/images/${encodeURIComponent(series)}/${encodeURIComponent(chapter)}/${encodeURIComponent(page)}`;

    return `
      <div class="page-container loading" data-page="${index + 1}" data-src="${imageUrl}">
        <div class="loading">Loading page ${index + 1}</div>
      </div>
    `;
  },

  /**
   * Setup IntersectionObserver for lazy loading
   */
  setupLazyLoading(container) {
    // Cleanup previous observer
    if (this.observer) {
      this.observer.disconnect();
    }

    const options = {
      root: null,
      rootMargin: '200px', // Load images 200px before they enter viewport
      threshold: 0
    };

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const pageContainer = entry.target;
        const pageNum = parseInt(pageContainer.dataset.page);

        if (entry.isIntersecting) {
          // Load the image if not already loaded
          if (pageContainer.classList.contains('loading')) {
            this.loadPage(pageContainer);
          }
          this.visiblePages.add(pageNum);
        } else {
          this.visiblePages.delete(pageNum);
        }
      });

      // Update current page indicator
      this.updateCurrentPage();
    }, options);

    // Observe all page containers
    container.querySelectorAll('.page-container').forEach(el => {
      this.observer.observe(el);
    });

    // Setup chapter navigation
    const prevBtn = container.querySelector('#prevChapterBtn');
    const nextBtn = container.querySelector('#nextChapterBtn');

    if (prevBtn && this.chapterData.previousChapter) {
      prevBtn.addEventListener('click', () => {
        Router.navigate(`/manga/${encodeURIComponent(this.currentSeries)}/${encodeURIComponent(this.chapterData.previousChapter)}`);
      });
    }

    if (nextBtn && this.chapterData.nextChapter) {
      nextBtn.addEventListener('click', () => {
        Router.navigate(`/manga/${encodeURIComponent(this.currentSeries)}/${encodeURIComponent(this.chapterData.nextChapter)}`);
      });
    }
  },

  /**
   * Load a page image
   */
  loadPage(pageContainer) {
    const src = pageContainer.dataset.src;
    const pageNum = pageContainer.dataset.page;

    const img = new Image();
    img.onload = () => {
      pageContainer.innerHTML = '';
      pageContainer.appendChild(img);
      pageContainer.classList.remove('loading');
    };
    img.onerror = () => {
      pageContainer.innerHTML = `<div class="error">Failed to load page ${pageNum}</div>`;
      pageContainer.classList.remove('loading');
    };
    img.src = src;
    img.alt = `Page ${pageNum}`;
  },

  /**
   * Update the current page indicator
   */
  updateCurrentPage() {
    const currentPageEl = document.getElementById('currentPage');
    const indicatorPageEl = document.getElementById('indicatorPage');

    if (this.visiblePages.size > 0) {
      const minPage = Math.min(...this.visiblePages);
      if (currentPageEl) currentPageEl.textContent = minPage;
      if (indicatorPageEl) indicatorPageEl.textContent = minPage;
    }
  },

  /**
   * Setup scroll tracking for progress saving
   */
  setupScrollTracking() {
    let indicatorTimeout = null;
    const indicator = document.getElementById('pageIndicator');

    const handleScroll = () => {
      // Show page indicator briefly
      if (indicator) {
        indicator.classList.add('visible');
        clearTimeout(indicatorTimeout);
        indicatorTimeout = setTimeout(() => {
          indicator.classList.remove('visible');
        }, 1500);
      }

      // Debounce progress saving
      clearTimeout(this.saveProgressTimeout);
      this.saveProgressTimeout = setTimeout(() => {
        this.saveProgress();
      }, 500);

      // Check if reached end of chapter
      this.checkChapterCompletion();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    // Store cleanup function
    this._scrollCleanup = () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(indicatorTimeout);
      clearTimeout(this.saveProgressTimeout);
    };
  },

  /**
   * Save current reading progress
   */
  saveProgress() {
    if (!this.currentSeries || !this.currentChapter) return;

    const currentPage = this.visiblePages.size > 0 ? Math.min(...this.visiblePages) : 1;
    const scrollPosition = window.scrollY;

    Storage.markChapterInProgress(
      this.currentSeries,
      this.currentChapter,
      currentPage,
      scrollPosition
    );
  },

  /**
   * Restore scroll position when returning to a chapter
   */
  restoreScrollPosition() {
    const progress = Storage.getChapterProgress(this.currentSeries, this.currentChapter);

    if (progress.scrollPosition > 0 && progress.status !== 'completed') {
      // Small delay to ensure images have started loading
      setTimeout(() => {
        window.scrollTo({
          top: progress.scrollPosition,
          behavior: 'instant'
        });
      }, 100);
    }
  },

  /**
   * Check if user has reached the end of the chapter
   */
  checkChapterCompletion() {
    const totalPages = this.chapterData?.pages?.length || 0;
    if (totalPages === 0) return;

    // Check if last page is visible
    if (this.visiblePages.has(totalPages)) {
      // Check if scrolled near the bottom
      const scrolledToBottom = (window.innerHeight + window.scrollY) >= (document.body.offsetHeight - 200);

      if (scrolledToBottom) {
        Storage.markChapterCompleted(this.currentSeries, this.currentChapter);
      }
    }
  },

  /**
   * Cleanup when leaving reader
   */
  cleanup() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this._scrollCleanup) {
      this._scrollCleanup();
      this._scrollCleanup = null;
    }
    this.visiblePages.clear();
  },

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};
