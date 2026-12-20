import { describe, expect, it } from 'vitest';
import { isClockBehind } from '../../src/lib/clock';
import { boxInPixels, cropAround } from '../../src/lib/crop';

const PHOTO = { width: 2000, height: 1000 };

describe('crop around the digits', () => {
  it('turns the 0 to 1000 box into pixels of each side', () => {
    expect(boxInPixels({ xmin: 400, xmax: 500, ymin: 500, ymax: 550 }, PHOTO)).toEqual({
      left: 800,
      top: 500,
      width: 200,
      height: 50,
    });
  });

  it('adds 80% of the width each side and 120% of the height above and below', () => {
    expect(cropAround({ left: 800, top: 500, width: 200, height: 50 }, PHOTO)).toEqual({
      left: 640,
      top: 440,
      width: 520,
      height: 170,
    });
  });

  it('stays inside the photo at its corners', () => {
    expect(cropAround({ left: 0, top: 0, width: 200, height: 50 }, PHOTO)).toEqual({
      left: 0,
      top: 0,
      width: 360,
      height: 110,
    });
    expect(cropAround({ left: 1900, top: 980, width: 100, height: 20 }, PHOTO)).toEqual({
      left: 1820,
      top: 956,
      width: 180,
      height: 44,
    });
  });
});

describe('phone clock', () => {
  const builtOn = { year: 2026, month: 12, day: 20 };
  it.each([
    [{ year: 2026, month: 12, day: 19 }, true],
    [{ year: 2020, month: 1, day: 1 }, true],
    [{ year: 2026, month: 12, day: 20 }, false],
    [{ year: 2027, month: 1, day: 1 }, false],
  ])('%j', (today, behind) => {
    expect(isClockBehind(today, builtOn)).toBe(behind);
  });
});
