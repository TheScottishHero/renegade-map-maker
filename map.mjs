#!/usr/bin/env node
// The one command of this package. Try: node map.mjs help
process.env.MAP_STUDIO_MAIN = '1';
await import('./source/tools/map-studio/studio.mjs');
