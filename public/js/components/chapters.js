/**
 * Chapters component - displays chapter list for a manga
 */
const Chapters = {
  /**
   * Render the chapters view
   */
  async render(container, series) {
    container.innerHTML = '<div class="loading">Loading chapters</div>';

    try {
      const response = await fetch(`/api/manga/${encodeURIComponent(series)}/chapters`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Manga not found');
        }
        throw new Error('Failed to fetch chapters');
      }

      const data = await response.json();

      if (data.chapters.length === 0) {
        container.innerHTML = `
          <div class="error">
            <div class="error-title">No chapters found</div>
            <p>This manga has no chapter folders.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="chapter-list">
          ${data.chapters.map((chapter, index) => this.renderChapterItem(series, chapter, index + 1)).join('')}
        </div>
      `;

      // Add click handlers
      container.querySelectorAll('.chapter-item').forEach(item => {
        item.addEventListener('click', () => {
          const chapter = item.dataset.chapter;
          Router.navigate(`/manga/${encodeURIComponent(series)}/${encodeURIComponent(chapter)}`);
        });
      });

    } catch (error) {
      console.error('Error loading chapters:', error);
      container.innerHTML = `
        <div class="error">
          <div class="error-title">Failed to load chapters</div>
          <p>${error.message}</p>
        </div>
      `;
    }
  },

  /**
   * Render a single chapter item
   */
  renderChapterItem(series, chapter, number) {
    const status = Storage.getChapterStatus(series, chapter.name);
    const statusClass = status !== 'unread' ? status : '';
    const statusLabel = status === 'completed' ? 'Read' : status === 'in-progress' ? 'Reading' : '';

    return `
      <div class="chapter-item ${statusClass}" data-chapter="${this.escapeHtml(chapter.name)}">
        <div class="chapter-number">${number}</div>
        <div class="chapter-info">
          <div class="chapter-title" title="${this.escapeHtml(chapter.name)}">${this.escapeHtml(chapter.name)}</div>
          <div class="chapter-meta">${chapter.pageCount} page${chapter.pageCount !== 1 ? 's' : ''}</div>
        </div>
        ${statusLabel ? `<div class="chapter-status ${statusClass}">${statusLabel}</div>` : ''}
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
