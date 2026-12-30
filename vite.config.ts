import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Genera sw.js con todos los archivos del build, para que la app funcione completa sin conexión */
function serviceWorker(): Plugin {
  return {
    name: 'sn-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const pub = readdirSync('public').sort();
      // los .woff son respaldo para navegadores que no tienen service worker
      const built = Object.keys(bundle).filter(f => f !== 'index.html' && !f.endsWith('.woff'));
      const files = ['/', ...[...built, ...pub].map(f => `/${f}`)];
      const hash = createHash('sha256').update(files.join());
      for (const f of pub) hash.update(readFileSync(`public/${f}`));
      const html = bundle['index.html'];
      if (html && 'source' in html) hash.update(html.source);
      const source = readFileSync('sw.template.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 10))
        .replace('__FILES__', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    }
  };
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  test: { environment: 'node', include: ['src/**/*.test.{ts,tsx}'] }
});
