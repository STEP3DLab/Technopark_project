import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const publicFiles = [
  'index.html', 'styles.css', 'journal.css', 'app.js', 'storage.js',
  'assets/mark.svg', 'assets/editorial', 'assets/still-life',
  'conference/index.html', 'test-manager-preview.html',
];

await fs.rm(dist, {recursive: true, force: true});
for (const name of publicFiles) {
  const target = path.join(dist, name);
  await fs.mkdir(path.dirname(target), {recursive: true});
  await fs.cp(path.join(root, name), target, {recursive: true});
}
console.log('Static preview ready in dist.');
