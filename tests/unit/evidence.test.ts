import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { metadataLeftIn, preparePhoto } from '../../scripts/lib/photos';
import { leastTrusting, median, modeFor, outcomeOf, scoreReads } from '../../scripts/lib/score';
import { parseGateTruth, parseStreetTruth, placePhrase } from '../../scripts/lib/truth';
import type { RunResult, Score } from '../../shared/types/evidence';
import type { Confidence } from '../../shared/types/reader';

const read = (dateCode: string, confidence: Confidence = 'high'): RunResult => ({
  outcome: 'read',
  dateCode,
  confidence,
  box: null,
  tin: null,
});
const NOTHING: RunResult = { outcome: 'no_date_code', problem: 'no_date_code_visible' };
const TIMED_OUT: RunResult = { outcome: 'error', reason: 'timeout' };

describe('outcome of one read', () => {
  it.each([
    ['2319', read('2319'), 'correct'],
    ['2319', read('2819'), 'wrong'],
    ['2319', NOTHING, 'missed'],
    ['none-on-this-side', NOTHING, 'correct-none'],
    ['none-on-this-side', read('2319'), 'false-find'],
    ['unreadable-by-eye', read('2319'), 'left-out'],
    ['2319', TIMED_OUT, 'missed'],
    ['none-on-this-side', TIMED_OUT, 'left-out'],
  ] as const)('truth %s', (trueCode, result, outcome) => {
    expect(outcomeOf(trueCode, result)).toBe(outcome);
  });
});

describe('score', () => {
  it('leaves photos without four true digits out of the read rate', () => {
    const score = scoreReads([
      { outcome: 'correct', result: read('2319') },
      { outcome: 'wrong', result: read('2819', 'medium') },
      { outcome: 'wrong', result: read('2819', 'low') },
      { outcome: 'missed', result: NOTHING },
      { outcome: 'correct-none', result: NOTHING },
      { outcome: 'left-out', result: read('2319') },
    ]);
    expect(score).toMatchObject({ dated: 4, readRate: 0.25, confidentWrong: 1, leftOut: 1 });
  });
});

describe('mode', () => {
  const BASE: Score = {
    dated: 10,
    correct: 0,
    wrong: 0,
    missed: 0,
    confidentWrong: 0,
    correctNone: 0,
    falseFind: 0,
    falseFindHigh: 0,
    leftOut: 0,
    readRate: 1,
  };
  it.each([
    [{ readRate: 0.8 }, 'photo-first'],
    [{ readRate: 0.79 }, 'photo-check'],
    [{ readRate: 0.9, confidentWrong: 1 }, 'photo-check'],
    [{ readRate: 0.5 }, 'photo-check'],
    [{ readRate: 0.49 }, 'typed-first'],
    [{ readRate: 0.9, confidentWrong: 2 }, 'typed-first'],
    [{ readRate: 1, falseFindHigh: 1 }, 'typed-first'],
  ])('%o gives %s', (changes, mode) => {
    expect(modeFor({ ...BASE, ...changes })).toBe(mode);
  });
});

describe('truth file', () => {
  const HEADER = 'id,true_code,mounted,wall,light,flash,notes';

  it('reads a row, commas in the notes included', () => {
    expect(parseGateTruth(`${HEADER}\n01,2319,fitted,outer,night,on,dusty, Stand A\n`)).toEqual([
      {
        id: '01',
        true_code: '2319',
        mounted: 'fitted',
        wall: 'outer',
        light: 'night',
        flash: 'on',
        notes: 'dusty, Stand A',
      },
    ]);
  });

  it('names the line that is not filled in', () => {
    expect(() => parseGateTruth(`${HEADER}\n01,,,,,on,\n`)).toThrow('truth.csv line 2');
  });
});

describe('photo preparation', () => {
  it('turns the photo upright, limits its size and drops position and device data', async () => {
    const original = await sharp({
      create: { width: 4000, height: 3000, channels: 3, background: '#222' },
    })
      .withMetadata({ orientation: 6 })
      .withExifMerge({
        IFD0: { Make: 'Phone' },
        IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '6/1 27/1 0/1' },
      })
      .jpeg()
      .toBuffer();
    expect(await metadataLeftIn(original)).toContain('exif');

    const photo = await preparePhoto(original);
    expect(await metadataLeftIn(photo)).toEqual([]);
    expect(await sharp(photo).metadata()).toMatchObject({
      format: 'jpeg',
      width: 1536,
      height: 2048,
    });
  });

  it('never enlarges', async () => {
    const small = await sharp({
      create: { width: 800, height: 600, channels: 3, background: '#222' },
    })
      .jpeg()
      .toBuffer();
    expect(await sharp(await preparePhoto(small)).metadata()).toMatchObject({ width: 800 });
  });
});

describe('street run', () => {
  it('never trusts the reader more than the weaker of two runs', () => {
    expect(leastTrusting('photo-first', 'photo-check')).toBe('photo-check');
    expect(leastTrusting('typed-first', 'photo-first')).toBe('typed-first');
    expect(leastTrusting('photo-first', 'photo-first')).toBe('photo-first');
  });

  it.each([
    [[3], 3],
    [[5, 1, 3], 3],
    [[4, 1, 2, 8], 3],
  ])('median of %j', (values, expected) => {
    expect(median(values)).toBe(expected);
  });

  it.each([
    [['Stand A', 'Stand B'], 'at Lagos tyre stands'],
    [['Stand A', 'Stand A'], 'at a Lagos tyre stand'],
    [['Stand A', 'Stand B', 'car park'], 'at Lagos tyre stands and on parked cars'],
    [['car park'], 'on parked cars in Lagos'],
  ])('%j reads as "%s"', (places, phrase) => {
    expect(placePhrase(places, 'Lagos')).toBe(phrase);
  });

  it('reads the place column and refuses a real name in it', () => {
    const header = 'id,true_code,mounted,wall,light,flash,place,notes';
    const row = (place: string) => `${header}\n01,2319,loose,outer,day,on,${place},dusty, worn\n`;
    expect(parseStreetTruth(row('Stand A'))[0]).toMatchObject({
      place: 'Stand A',
      notes: 'dusty, worn',
    });
    expect(() => parseStreetTruth(row('Some Tyre Shop'))).toThrow('Place is');
  });
});
