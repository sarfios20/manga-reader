/**
 * Main application entry point
 */
const App = {
  mainContainer: null,
  breadcrumbContainer: null,
  backToTopButton: null,

  /**
   * Initialize the application
   */
  init() {
    this.mainContainer = document.getElementById('main');
    this.breadcrumbContainer = document.getElementById('breadcrumb');
    this.backToTopButton = document.getElementById('backToTop');

    // Setup routes
    this.setupRoutes();

    // Setup keyboard navigation
    this.setupKeyboardNavigation();

    // Setup back to top button
    this.setupBackToTop();

    // Initialize router
    Router.init();
  },

  /**
   * Setup application routes
   */
  setupRoutes() {
    // Library (home)
    Router.on('/', async () => {
      Reader.cleanup();
      this.updateBreadcrumb([{ label: 'Library', active: true }]);
      await Library.render(this.mainContainer);
      window.scrollTo(0, 0);
    });

    // Manga chapters list
    Router.on('/manga/:series', async ({ series }) => {
      Reader.cleanup();
      this.updateBreadcrumb([
        { label: 'Library', href: '#/' },
        { label: series, active: true }
      ]);
      await Chapters.render(this.mainContainer, series);
      window.scrollTo(0, 0);
    });

    // Chapter reader
    Router.on('/manga/:series/:chapter', async ({ series, chapter }) => {
      Reader.cleanup();
      this.updateBreadcrumb([
        { label: 'Library', href: '#/' },
        { label: series, href: `#/manga/${encodeURIComponent(series)}` },
        { label: chapter, active: true }
      ]);
      await Reader.render(this.mainContainer, series, chapter);
    });
  },

  /**
   * Update the breadcrumb navigation
   */
  updateBreadcrumb(items) {
    const html = items.map((item, index) => {
      const separator = index > 0 ? '<span class="breadcrumb-separator">›</span>' : '';
      const content = item.href
        ? `<a href="${item.href}" class="breadcrumb-item">${this.escapeHtml(item.label)}</a>`
        : `<span class="breadcrumb-item active">${this.escapeHtml(item.label)}</span>`;
      return separator + content;
    }).join('');

    this.breadcrumbContainer.innerHTML = html;
  },

  /**
   * Setup keyboard navigation
   */
  setupKeyboardNavigation() {
    document.addEventListener('keydown', (e) => {
      // Don't handle if user is typing in an input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
      }

      const route = Router.currentRoute;
      if (!route) return;

      // Reader keyboard controls
      if (route.path.startsWith('/manga/') && route.params.chapter) {
        switch (e.key) {
          case 'ArrowRight':
          case 'n':
            // Next chapter
            if (Reader.chapterData?.nextChapter) {
              e.preventDefault();
              Router.navigate(`/manga/${encodeURIComponent(Reader.currentSeries)}/${encodeURIComponent(Reader.chapterData.nextChapter)}`);
            }
            break;

          case 'ArrowLeft':
          case 'p':
            // Previous chapter
            if (Reader.chapterData?.previousChapter) {
              e.preventDefault();
              Router.navigate(`/manga/${encodeURIComponent(Reader.currentSeries)}/${encodeURIComponent(Reader.chapterData.previousChapter)}`);
            }
            break;

          case 'Home':
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            break;

          case 'End':
            e.preventDefault();
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            break;

          case ' ':
            // Space for page down (let browser handle it)
            break;

          case 'Escape':
            // Go back to chapter list
            e.preventDefault();
            Router.navigate(`/manga/${encodeURIComponent(Reader.currentSeries)}`);
            break;
        }
      }

      // Global shortcuts
      switch (e.key) {
        case 'Backspace':
          // Go back
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            window.history.back();
          }
          break;
      }
    });
  },

  /**
   * Setup back to top button
   */
  setupBackToTop() {
    // Show/hide based on scroll position
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (window.scrollY > 500) {
            this.backToTopButton.classList.add('visible');
          } else {
            this.backToTopButton.classList.remove('visible');
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    // Scroll to top on click
    this.backToTopButton.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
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

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
