/**
 * Library component - displays manga grid
 */
const Library = {
  /**
   * Render the library view
   */
  async render(container) {
    container.innerHTML = '<div class="loading">Loading library</div>';

    try {
      const response = await fetch('/api/library');
      if (!response.ok) throw new Error('Failed to fetch library');

      const library = await response.json();

      if (library.length === 0) {
        container.innerHTML = `
          <div class="error">
            <div class="error-title">No manga found</div>
            <p>Add manga folders to your library directory to get started.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="library-grid">
          ${library.map(manga => this.renderMangaCard(manga)).join('')}
        </div>
      `;

      // Add click handlers
      container.querySelectorAll('.manga-card').forEach(card => {
        card.addEventListener('click', () => {
          const series = card.dataset.series;
          Router.navigate(`/manga/${encodeURIComponent(series)}`);
        });
      });

    } catch (error) {
      console.error('Error loading library:', error);
      container.innerHTML = `
        <div class="error">
          <div class="error-title">Failed to load library</div>
          <p>${error.message}</p>
        </div>
      `;
    }
  },

  /**
   * Render a single manga card
   */
  renderMangaCard(manga) {
    const coverUrl = manga.cover
      ? `/images/${encodeURIComponent(manga.cover.series)}/${encodeURIComponent(manga.cover.chapter)}/${encodeURIComponent(manga.cover.page)}`
      : null;

    return `
      <div class="manga-card" data-series="${this.escapeHtml(manga.name)}">
        <div class="manga-card-cover">
          ${coverUrl
            ? `<img src="${coverUrl}" alt="${this.escapeHtml(manga.name)}" loading="lazy">`
            : '<span class="no-cover">?</span>'
          }
        </div>
        <div class="manga-card-info">
          <div class="manga-card-title" title="${this.escapeHtml(manga.name)}">${this.escapeHtml(manga.name)}</div>
          <div class="manga-card-meta">${manga.chapterCount} chapter${manga.chapterCount !== 1 ? 's' : ''}</div>
        </div>
      </div>
    `;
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
