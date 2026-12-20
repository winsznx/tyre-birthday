import { describe, expect, it } from 'vitest';
import {
  decodeTyre,
  firstSunday,
  formatDate,
  formatSpan,
  formatWeek,
  sundayOfWeek,
  type DecodedTyre,
  type DecodeError,
} from '../../shared/decoder';

const TODAY = { year: 2026, month: 12, day: 20 };

const decoded = (input: string): DecodedTyre => {
  const result = decodeTyre(input, TODAY);
  if (!result.ok) throw new Error(`${input} failed with ${result.error}`);
  return result.tyre;
};

interface Expected {
  week: number;
  year: number;
  date: string;
  age: string;
  side: 'past' | 'inside';
  span: string;
  yearOfLife: number;
}

const CASE_1: Expected = {
  week: 23,
  year: 2019,
  date: '9 June 2019',
  age: '7 years 6 months',
  side: 'past',
  span: '3 years 6 months',
  yearOfLife: 8,
};

const row = (
  week: number,
  year: number,
  date: string,
  age: string,
  side: 'past' | 'inside',
  span: string,
  yearOfLife: number,
): Expected => ({ week, year, date, age, side, span, yearOfLife });

describe('four-digit codes', () => {
  it.each<[number, string, Expected]>([
    [1, '2319', CASE_1],
    [
      2,
      '0109',
      row(1, 2009, '4 January 2009', '17 years 11 months', 'past', '13 years 11 months', 18),
    ],
    [
      3,
      '5026',
      row(50, 2026, '13 December 2026', 'under 1 month', 'inside', '3 years 11 months', 1),
    ],
    [4, '5126', row(51, 2026, '20 December 2026', 'under 1 month', 'inside', '4 years', 1)],
    [
      7,
      '0100',
      row(1, 2000, '2 January 2000', '26 years 11 months', 'past', '22 years 11 months', 27),
    ],
    [
      8,
      '5300',
      row(53, 2000, '31 December 2000', '25 years 11 months', 'past', '21 years 11 months', 26),
    ],
    [9, '5323', row(53, 2023, '31 December 2023', '2 years 11 months', 'inside', '1 year', 3)],
    [
      10,
      '5320',
      row(53, 2020, '25 December 2020', '5 years 11 months', 'past', '1 year 11 months', 6),
    ],
    [11, '2522', row(25, 2022, '19 June 2022', '4 years 6 months', 'past', '6 months', 5)],
    [12, '5122', row(51, 2022, '18 December 2022', '4 years', 'past', 'under 1 month', 5)],
    [
      13,
      '5222',
      row(52, 2022, '25 December 2022', '3 years 11 months', 'inside', 'under 1 month', 4),
    ],
    [14, '0126', row(1, 2026, '4 January 2026', '11 months', 'inside', '3 years', 1)],
    [
      15,
      '1016',
      row(10, 2016, '6 March 2016', '10 years 9 months', 'past', '6 years 9 months', 11),
    ],
    [16, '4714', row(47, 2014, '23 November 2014', '12 years', 'past', '8 years', 13)],
    [
      17,
      '4599',
      row(45, 1999, '7 November 1999', '27 years 1 month', 'past', '23 years 1 month', 28),
    ],
    [
      18,
      '0825',
      row(8, 2025, '23 February 2025', '1 year 9 months', 'inside', '2 years 2 months', 2),
    ],
    [25, ' 23 19 ', CASE_1],
    [26, '*2319*', CASE_1],
    [27, 'DOT 4B9X JHRR 2319', CASE_1],
    [28, 'dot4b9xjh122319', CASE_1],
  ])('case %i: %s', (_case, input, expected) => {
    const tyre = decoded(input);
    expect({
      week: tyre.week,
      year: tyre.year,
      date: formatDate(tyre.codeDate),
      age: formatSpan(tyre.age),
      side: tyre.frscLine.side,
      span: formatSpan(tyre.frscLine.span),
      yearOfLife: tyre.yearOfLife,
    }).toEqual(expected);
    expect(tyre.beforeJuly2000).toBe(false);
  });

  it('flags week 53 only in a year that has no week 53', () => {
    expect(decoded('5320').lastWeekOfYear).toBe(true);
    expect(decoded('5300').lastWeekOfYear).toBe(false);
    expect(decoded('5323').lastWeekOfYear).toBe(false);
  });
});

describe('three-digit codes', () => {
  it.each<[number, string, number, number, string, string]>([
    [31, '258', 25, 1998, '21 June 1998', '28 years 5 months'],
    [32, '250', 25, 2000, '18 June 2000', '26 years 6 months'],
    [33, '300', 30, 1990, '29 July 1990', '36 years 4 months'],
    [34, '016', 1, 1996, '7 January 1996', '30 years 11 months'],
  ])('case %i: %s', (_case, input, week, year, date, age) => {
    const tyre = decoded(input);
    expect(tyre.beforeJuly2000).toBe(true);
    expect([tyre.week, tyre.year, formatDate(tyre.codeDate), formatSpan(tyre.age)]).toEqual([
      week,
      year,
      date,
      age,
    ]);
  });
});

describe('refused input', () => {
  it.each<[number, string, DecodeError]>([
    [5, '5226', 'FUTURE'],
    [6, '1227', 'FUTURE'],
    [19, '0000', 'WEEK_RANGE'],
    [20, '5419', 'WEEK_RANGE'],
    [21, '23A9', 'NOT_DIGITS'],
    [22, '', 'EMPTY'],
    [23, '23', 'LENGTH'],
    [24, '23195', 'LENGTH'],
    [29, 'DOT 4B9X JHRR', 'NO_DATE_IN_TEXT'],
    [30, 'DOT 4B9X J123', 'NO_DATE_IN_TEXT'],
    [35, '009', 'WEEK_RANGE'],
  ])('case %i: "%s"', (_case, input, error) => {
    expect(decodeTyre(input, TODAY)).toMatchObject({ ok: false, error });
  });

  it('names the week that has not happened yet', () => {
    expect(decodeTyre('5226', TODAY)).toEqual({ ok: false, error: 'FUTURE', week: 52, year: 2026 });
  });
});

describe('calendar', () => {
  it.each([
    [1997, '5 January 1997'],
    [1998, '4 January 1998'],
    [2009, '4 January 2009'],
  ])('first Sunday of %i', (year, expected) => {
    expect(formatDate(firstSunday(year))).toBe(expected);
  });

  it("matches the regulation's own examples", () => {
    expect(formatDate(sundayOfWeek(1997, 31))).toBe('3 August 1997');
    expect(formatDate(sundayOfWeek(1998, 1))).toBe('4 January 1998');
  });

  it('moves a 29 February code date to 28 February on the FRSC line', () => {
    const tyre = decodeTyre('0904', { year: 2008, month: 2, day: 28 });
    expect(tyre).toMatchObject({
      ok: true,
      tyre: { codeDate: { year: 2004, month: 2, day: 29 }, frscLine: { side: 'inside' } },
    });
  });
});

describe('wording', () => {
  it.each([
    [{ years: 0, months: 0 }, 'under 1 month'],
    [{ years: 0, months: 1 }, '1 month'],
    [{ years: 1, months: 0 }, '1 year'],
    [{ years: 1, months: 1 }, '1 year 1 month'],
    [{ years: 4, months: 0 }, '4 years'],
    [{ years: 7, months: 6 }, '7 years 6 months'],
  ])('%o', (span, expected) => {
    expect(formatSpan(span)).toBe(expected);
  });

  it('pads the week to two digits', () => {
    expect(formatWeek(8)).toBe('08');
  });
});
