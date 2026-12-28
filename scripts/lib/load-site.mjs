import { createServer } from 'vite';

/**
 * Starts Vite, which lets a script load the site's own TypeScript files:
 *   const { settings } = await loader.ssrLoadModule('/src/lib/content/index.ts');
 * Nothing is type-checked and no web server is started. Call
 * `loader.close()` when done, or the script never ends.
 *
 * `options` replace the usual ones: the tests load files from a folder of
 * their own.
 * @param {import('vite').InlineConfig} [options]
 */
export const startSiteLoader = (options = {}) =>
  createServer({
    // The same "@/..." and "@content/..." shortcuts as the tests.
    configFile: 'vitest.config.mts',
    appType: 'custom',
    logLevel: 'silent', // the script prints its own messages
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    ...options,
  });
