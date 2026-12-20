import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { listOriginals, metadataLeftIn, preparePhoto } from './lib/photos';

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  throw new Error('Usage: npm run photos:prep -- <folder of originals> <output folder>');
}

const originals = await listOriginals(input);
if (originals.length === 0) throw new Error(`No photos in ${input}`);
await mkdir(output, { recursive: true });

for (const [index, name] of originals.entries()) {
  const photo = await preparePhoto(join(input, name));
  const left = await metadataLeftIn(photo);
  if (left.length > 0) throw new Error(`${name} still carries ${left.join(', ')}`);

  const cleanName = `${String(index + 1).padStart(2, '0')}.jpg`;
  await writeFile(join(output, cleanName), photo);
  console.log(`${name} -> ${cleanName}: no position or device data, ${photo.length} bytes`);
}
