import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import ts from 'typescript';
import { MAX_PHOTO_BYTES } from '../../server/settings';

const prepareInPage = async (
  page: import('@playwright/test').Page,
  original: Buffer,
): Promise<Buffer | string> => {
  const source = await readFile('src/lib/prepare-photo.ts', 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const result = await page.evaluate(
    async ({ code, photo }) => {
      const library = await import(`data:text/javascript;base64,${btoa(code)}`);
      const bytes = Uint8Array.from(atob(photo), (c) => c.charCodeAt(0));
      try {
        const { blob } = await library.preparePhoto(new Blob([bytes]));
        const prepared = new Uint8Array(await blob.arrayBuffer());
        return { photo: Array.from(prepared, (b) => String.fromCharCode(b)).join('') };
      } catch (error) {
        return { error: error instanceof Error ? error.name : 'unknown' };
      }
    },
    { code: outputText, photo: original.toString('base64') },
  );
  return result.photo === undefined ? result.error : Buffer.from(result.photo, 'latin1');
};

const noise = (width: number, height: number) =>
  sharp({
    create: {
      width,
      height,
      channels: 3,
      background: '#222',
      noise: { type: 'gaussian', mean: 128, sigma: 60 },
    },
  });

test('shrinks a worst-case 12 megapixel photo under the upload limit, upright and clean', async ({
  page,
}) => {
  const original = await noise(4032, 3024)
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '6/1 27/1 0/1' } })
    .jpeg({ quality: 95 })
    .toBuffer();
  expect(original.length).toBeGreaterThan(MAX_PHOTO_BYTES);

  const prepared = await prepareInPage(page, original);
  if (typeof prepared === 'string') throw new Error(prepared);
  expect(prepared.length).toBeLessThanOrEqual(MAX_PHOTO_BYTES);
  const { format, width, height, exif } = await sharp(prepared).metadata();
  expect({ format, width, height, exif }).toEqual({
    format: 'jpeg',
    width: 1536,
    height: 2048,
    exif: undefined,
  });
});

test('never enlarges a small photo', async ({ page }) => {
  const prepared = await prepareInPage(page, await noise(800, 600).jpeg().toBuffer());
  expect(await sharp(prepared as Buffer).metadata()).toMatchObject({ width: 800, height: 600 });
});

test('names a file that is not a photo', async ({ page }) => {
  expect(await prepareInPage(page, Buffer.from('not a photo'))).toBe('UnreadablePhotoError');
});
