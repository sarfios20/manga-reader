/**
 * Simple hash-based router
 */
const Router = {
  routes: {},
  currentRoute: null,

  /**
   * Register a route handler
   */
  on(pattern, handler) {
    this.routes[pattern] = handler;
  },

  /**
   * Navigate to a path
   */
  navigate(path) {
    window.location.hash = path;
  },

  /**
   * Parse the current hash and extract route info
   */
  parseHash() {
    const hash = window.location.hash.slice(1) || '/';
    return hash;
  },

  /**
   * Match a path against registered routes
   */
  matchRoute(path) {
    // Exact match first
    if (this.routes[path]) {
      return { handler: this.routes[path], params: {} };
    }

    // Pattern matching
    for (const [pattern, handler] of Object.entries(this.routes)) {
      const params = this.matchPattern(pattern, path);
      if (params) {
        return { handler, params };
      }
    }

    return null;
  },

  /**
   * Match a path against a pattern with :param placeholders
   */
  matchPattern(pattern, path) {
    const patternParts = pattern.split('/');
    const pathParts = path.split('/');

    if (patternParts.length !== pathParts.length) {
      return null;
    }

    const params = {};

    for (let i = 0; i < patternParts.length; i++) {
      const patternPart = patternParts[i];
      const pathPart = pathParts[i];

      if (patternPart.startsWith(':')) {
        // This is a parameter
        const paramName = patternPart.slice(1);
        params[paramName] = decodeURIComponent(pathPart);
      } else if (patternPart !== pathPart) {
        // Not a match
        return null;
      }
    }

    return params;
  },

  /**
   * Handle route change
   */
  async handleRouteChange() {
    const path = this.parseHash();
    const match = this.matchRoute(path);

    if (match) {
      this.currentRoute = { path, ...match };
      await match.handler(match.params);
    } else {
      // Default to library
      this.navigate('/');
    }
  },

  /**
   * Initialize router
   */
  init() {
    window.addEventListener('hashchange', () => this.handleRouteChange());
    window.addEventListener('load', () => this.handleRouteChange());
  }
};
