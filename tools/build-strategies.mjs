// Writes public/js/strategies.js (classic browser script) from lib/strategies.js, the single source.
// Run after editing the library:  node tools/build-strategies.mjs
import { writeFileSync } from 'node:fs';
import { STRATEGIES, stratNorm, stratFind } from '../lib/strategies.js';

export function browserSource() {
  return `'use strict';
/* strategies.js: teaching strategies library. GENERATED from lib/strategies.js by tools/build-strategies.mjs — edit that file, not this one. */
const STRATEGIES=${JSON.stringify(STRATEGIES)};
${stratNorm.toString()}
${stratFind.toString()}
`;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL('../public/js/strategies.js', import.meta.url), browserSource());
  console.log('wrote public/js/strategies.js');
}
