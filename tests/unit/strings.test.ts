import { describe, expect, it } from 'vitest';
import { translator } from '../../src/i18n';
import { en, type StringKey } from '../../src/i18n/en';
import { pcm } from '../../src/i18n/pcm';

const keys = Object.keys(en) as StringKey[];
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const VERDICT_WORDS = /\b(safe|unsafe|roadworthy|certified|approved|guaranteed|expired|expiry)\b/i;

describe('app strings', () => {
  it('has the same keys in both languages', () => {
    expect(Object.keys(pcm)).toEqual(keys);
  });

  it.each(keys)('%s uses only placeholders its English string has', (key) => {
    const english = placeholders(en[key]);
    expect(placeholders(pcm[key]).every((name) => english.includes(name))).toBe(true);
  });

  it.each(keys)('%s gives no verdict of its own', (key) => {
    expect(`${en[key]} ${pcm[key]}`).not.toMatch(VERDICT_WORDS);
  });

  it('fills placeholders', () => {
    expect(translator('en')('verdict.past', { span: '3 years 6 months' })).toBe(
      "Past FRSC's four-year line by 3 years 6 months.",
    );
    expect(translator('pcm')('confirm.yes', { code: '2319' })).toBe('Yes, na 2319');
  });
});
