const isCancelled = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

const pngOf = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made'))),
      'image/png',
    );
  });

const download = (file: File) => {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
};

/** Opens the phone's share sheet where it takes files, and downloads the picture otherwise. */
export const sharePicture = async (canvas: HTMLCanvasElement, fileName: string) => {
  const file = new File([await pngOf(canvas)], fileName, { type: 'image/png' });
  if (!navigator.canShare?.({ files: [file] })) return download(file);
  await navigator.share({ files: [file] }).catch((error: unknown) => {
    if (!isCancelled(error)) download(file);
  });
};

const copy = async (text: string): Promise<'copied'> => {
  await navigator.clipboard.writeText(text);
  return 'copied';
};

/** Copies the words where there is no share sheet, which is most laptops. */
export const shareText = async (text: string): Promise<'shared' | 'copied' | 'cancelled'> => {
  if (!navigator.share) return copy(text);
  try {
    await navigator.share({ text });
    return 'shared';
  } catch (error) {
    return isCancelled(error) ? 'cancelled' : copy(text);
  }
};
