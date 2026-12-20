import type { DateBox } from '../../shared/types/reader';

const BOX_SCALE = 1_000;
const EXTRA_WIDTH_EACH_SIDE = 0.8;
const EXTRA_HEIGHT_EACH_SIDE = 1.2;

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PhotoSize {
  width: number;
  height: number;
}

const rectBetween = (left: number, top: number, right: number, bottom: number): Rect => ({
  left,
  top,
  width: right - left,
  height: bottom - top,
});

/** The reader's box in pixels of the photo that was sent. */
export const boxInPixels = (box: DateBox, photo: PhotoSize): Rect =>
  rectBetween(
    (box.xmin / BOX_SCALE) * photo.width,
    (box.ymin / BOX_SCALE) * photo.height,
    (box.xmax / BOX_SCALE) * photo.width,
    (box.ymax / BOX_SCALE) * photo.height,
  );

/** The box with enough rubber around it to check the digits, kept inside the photo. */
export const cropAround = (box: Rect, photo: PhotoSize): Rect => {
  const sideways = box.width * EXTRA_WIDTH_EACH_SIDE;
  const upright = box.height * EXTRA_HEIGHT_EACH_SIDE;
  return rectBetween(
    Math.max(0, box.left - sideways),
    Math.max(0, box.top - upright),
    Math.min(photo.width, box.left + box.width + sideways),
    Math.min(photo.height, box.top + box.height + upright),
  );
};
