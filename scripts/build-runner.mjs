// Bundles the background Daily Guide into one plain script for the background runner engine.
// Output: public/runners/guide-runner.js (Vite copies public/ into the app). Run: npm run build:runner
import { build } from 'esbuild';

await build({
  entryPoints: ['src/background/entry.ts'],
  outfile: 'public/runners/guide-runner.js',
  bundle: true,
  format: 'iife',
  platform: 'neutral',
  target: 'es2019', // conservative for the runner's embedded engine
  minify: true,
  legalComments: 'none',
  banner: { js: '/* Lightline Daily Guide background runner. Built by scripts/build-runner.mjs; do not edit. */' }
});
console.log('built public/runners/guide-runner.js');
