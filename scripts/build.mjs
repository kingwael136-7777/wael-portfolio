import {mkdir, readdir, copyFile, rm} from 'node:fs/promises';
import {extname} from 'node:path';
await rm('public', { recursive: true, force: true });
await mkdir('public', {recursive: true});
const explicit = new Set(['index.html', 'script.js', 'styles.css']);
for (const file of await readdir('.')) {
  if (explicit.has(file) || ['.webp','.jpg','.jpeg','.png','.mp3'].includes(extname(file).toLowerCase())) {
    await copyFile(file, `public/${file}`);
  }
}
console.log('Public files copied. admin.html excluded.');
