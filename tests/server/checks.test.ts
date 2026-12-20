import { describe, expect, it } from 'vitest';
import { checkModelAnswer } from '../../server/checks';
import type { ModelAnswer } from '../../server/model-answer';

const TODAY = { year: 2026, month: 12, day: 20 };

const GOOD: ModelAnswer = {
  is_tyre: true,
  problem: 'none',
  tin_text: '4B9X JHRR 2319',
  date_code_found: true,
  date_code: '2319',
  confidence: 'high',
  box_2d: [410, 620, 480, 760],
};

const check = (changes: Partial<ModelAnswer>) => checkModelAnswer({ ...GOOD, ...changes }, TODAY);

describe('checks on the model answer', () => {
  it('passes a clean read through', () => {
    expect(check({})).toEqual({
      outcome: 'read',
      dateCode: '2319',
      confidence: 'high',
      box: { ymin: 410, xmin: 620, ymax: 480, xmax: 760 },
      tin: '4B9XJHRR2319',
    });
  });

  it('reports a photo that is not a tyre', () => {
    expect(check({ is_tyre: false })).toEqual({ outcome: 'not_a_tyre' });
  });

  it.each([
    [{ date_code_found: false, problem: 'partial_code_only' }, 'partial_code_only'],
    [{ date_code_found: false, problem: 'glare' }, 'glare'],
    [{ date_code_found: false, problem: 'none' }, 'no_date_code_visible'],
    [{ date_code: '', problem: 'none' }, 'no_date_code_visible'],
    [{ date_code: '19', problem: 'none' }, 'code_cut_off'],
    [{ date_code: '23191' }, 'code_cut_off'],
    [{ date_code: 'week' }, 'code_cut_off'],
  ] satisfies [Partial<ModelAnswer>, string][])('%o gives %s', (changes, problem) => {
    expect(check(changes)).toEqual({ outcome: 'no_date_code', problem });
  });

  it('keeps only the digits of the date code', () => {
    expect(check({ date_code: '(23 19)' })).toMatchObject({ dateCode: '2319', confidence: 'high' });
  });

  it.each([
    ['three digits', { date_code: '258', tin_text: '4B9XJH258' }, 'low'],
    ['a week out of range', { date_code: '5419', tin_text: '4B9XJH5419' }, 'low'],
    ['a week that has not happened', { date_code: '5226', tin_text: '4B9XJH5226' }, 'low'],
    ['a full code that ends differently', { tin_text: '4B9X JHRR 2318' }, 'medium'],
    ['a symbol the code never uses', { tin_text: '4O9X JHRR 2319' }, 'medium'],
    ['no full code to compare', { tin_text: '' }, 'high'],
  ] satisfies [string, Partial<ModelAnswer>, string][])('%s: %o', (_name, changes, confidence) => {
    expect(check(changes)).toMatchObject({ outcome: 'read', confidence });
  });

  it('never raises a low confidence to medium', () => {
    expect(check({ confidence: 'low', tin_text: '4O9X' })).toMatchObject({ confidence: 'low' });
  });

  it.each([
    ['too few edges', [1, 2, 3]],
    ['an empty list', []],
    ['an edge off the scale', [410, 620, 480, 1001]],
    ['a fraction', [410.5, 620, 480, 760]],
    ['edges upside down', [480, 620, 410, 760]],
    ['edges back to front', [410, 760, 480, 620]],
  ])('drops a box with %s', (_name, box_2d) => {
    expect(check({ box_2d })).toMatchObject({ outcome: 'read', box: null });
  });

  it('never passes on text outside the symbols a tyre can carry', () => {
    expect(check({ tin_text: '<b>2319</b>' })).toMatchObject({ tin: null });
  });
});
