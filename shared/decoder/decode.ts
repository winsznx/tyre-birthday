import {
  addYears,
  isAfter,
  spanBetween,
  sundayOfWeek,
  type CivilDate,
  type Span,
} from './calendar.js';
import { cleanDateCode, type CleanError } from './clean.js';

export const FRSC_LINE_YEARS = 4;

const LAST_WEEK_NUMBER = 53;
/** Makers could start four-digit codes on 8 July 1999, so a code ending 99 is 1999. */
const FIRST_FOUR_DIGIT_YEAR = 99;
/** Three-digit codes ran until 1 July 2000, the end of week 26. */
const LAST_THREE_DIGIT_WEEK_OF_2000 = 26;

export type DecodeError = CleanError | 'WEEK_RANGE' | 'FUTURE';

export interface DecodedTyre {
  code: string;
  week: number;
  year: number;
  codeDate: CivilDate;
  /** Week 53 of a year that has only 52: the calendar pushes it into the next year. */
  lastWeekOfYear: boolean;
  /** Three-digit code: the year is the latest possible and the age is a minimum. */
  beforeJuly2000: boolean;
  age: Span;
  frscLine: { side: 'past' | 'inside'; span: Span };
  yearOfLife: number;
}

export type DecodeResult =
  | { ok: true; tyre: DecodedTyre }
  | { ok: false; error: CleanError | 'WEEK_RANGE' }
  | { ok: false; error: 'FUTURE'; week: number; year: number };

const yearOf = (code: string, week: number): number => {
  if (code.length === 4) {
    const yy = Number(code.slice(2));
    return yy === FIRST_FOUR_DIGIT_YEAR ? 1999 : 2000 + yy;
  }
  const y = Number(code.slice(2));
  return y === 0 && week <= LAST_THREE_DIGIT_WEEK_OF_2000 ? 2000 : 1990 + y;
};

const frscLineFor = (codeDate: CivilDate, today: CivilDate): DecodedTyre['frscLine'] => {
  const lineDate = addYears(codeDate, FRSC_LINE_YEARS);
  return isAfter(lineDate, today)
    ? { side: 'inside', span: spanBetween(today, lineDate) }
    : { side: 'past', span: spanBetween(lineDate, today) };
};

export const decodeTyre = (text: string, today: CivilDate): DecodeResult => {
  const cleaned = cleanDateCode(text);
  if ('error' in cleaned) return cleaned;

  const { code } = cleaned;
  const week = Number(code.slice(0, 2));
  if (week < 1 || week > LAST_WEEK_NUMBER) return { ok: false, error: 'WEEK_RANGE' };

  const year = yearOf(code, week);
  const sunday = sundayOfWeek(year, week);
  const lastWeekOfYear = sunday.year > year;
  const codeDate = lastWeekOfYear ? { year, month: 12, day: 25 } : sunday;
  if (isAfter(codeDate, today)) return { ok: false, error: 'FUTURE', week, year };

  const age = spanBetween(codeDate, today);
  return {
    ok: true,
    tyre: {
      code,
      week,
      year,
      codeDate,
      lastWeekOfYear,
      beforeJuly2000: code.length === 3,
      age,
      frscLine: frscLineFor(codeDate, today),
      yearOfLife: age.years + 1,
    },
  };
};
