// Copia motore, dati ed esempi condivisi nell'app e nell'estensione.
import { cp, mkdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const files = [['core/engine.js', 'engine.js'], ['core/education.js', 'education.js'], ['core/offers.js', 'offers.js'], ['core/products.js', 'products.js'], ['core/report.js', 'report.js'], ['core/samples.js', 'samples.js'], ['data/data.js', 'data.js'], ['data/blocklist.js', 'blocklist.js']];
for (const target of ['app/lib/', 'extension/lib/']) {
  await mkdir(new URL(target, root), { recursive: true });
  for (const [src, name] of files) await cp(new URL(src, root), new URL(target + name, root));
}
await cp(new URL('app/icons/', root), new URL('extension/icons/', root), { recursive: true });
console.log('Build completata: app/lib, extension/lib');
