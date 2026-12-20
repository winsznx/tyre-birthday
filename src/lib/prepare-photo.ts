const LONG_EDGE_PX = 2048;
const QUALITY = 0.85;
const SMALLER_QUALITY = 0.7;
const JPEG = 'image/jpeg';

/** Matches the function's own limit, which sits under Vercel's 4.5 MB cap on request bodies. */
export const MAX_UPLOAD_BYTES = 3_000_000;

export class UnreadablePhotoError extends Error {
  override name = 'UnreadablePhotoError';
}

export interface PreparedPhoto {
  blob: Blob;
  width: number;
  height: number;
}

const fitWithin = (width: number, height: number, longEdge: number) => {
  const scale = Math.min(1, longEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
};

const encode = (canvas: HTMLCanvasElement, quality: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new UnreadablePhotoError())),
      JPEG,
      quality,
    );
  });

const decode = (file: Blob): Promise<ImageBitmap> =>
  createImageBitmap(file, { imageOrientation: 'from-image' }).catch((cause: unknown) => {
    throw new UnreadablePhotoError(undefined, { cause });
  });

/** Turns the photo upright, shrinks it and re-encodes it, which drops position and device data. */
export const preparePhoto = async (file: Blob): Promise<PreparedPhoto> => {
  const bitmap = await decode(file);
  const size = fitWithin(bitmap.width, bitmap.height, LONG_EDGE_PX);
  const canvas = Object.assign(document.createElement('canvas'), size);
  const context = canvas.getContext('2d');
  if (!context) throw new UnreadablePhotoError();
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  const blob = await encode(canvas, QUALITY);
  return {
    blob: blob.size > MAX_UPLOAD_BYTES ? await encode(canvas, SMALLER_QUALITY) : blob,
    ...size,
  };
};
