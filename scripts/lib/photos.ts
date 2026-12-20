import { readdir } from 'node:fs/promises';
import sharp from 'sharp';

const LONG_EDGE_PX = 2048;
const JPEG_QUALITY = 85;
const PHOTO_FILE = /\.(jpe?g|png|webp)$/i;
const IGNORED_FILE = /^\./;

export const listOriginals = async (folder: string): Promise<string[]> => {
  const files = (await readdir(folder)).filter((name) => !IGNORED_FILE.test(name)).sort();
  const unreadable = files.filter((name) => !PHOTO_FILE.test(name));
  if (unreadable.length > 0) {
    throw new Error(`Export these as JPEG first: ${unreadable.join(', ')}`);
  }
  return files;
};

export const preparePhoto = (original: string | Buffer): Promise<Buffer> =>
  sharp(original)
    .autoOrient()
    .resize({
      width: LONG_EDGE_PX,
      height: LONG_EDGE_PX,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: JPEG_QUALITY })
    .toBuffer();

export const metadataLeftIn = async (photo: Buffer): Promise<string[]> => {
  const { exif, iptc, xmp, icc, comments } = await sharp(photo).metadata();
  return Object.entries({ exif, iptc, xmp, icc, comments })
    .filter(([, value]) => value !== undefined)
    .map(([name]) => name);
};
