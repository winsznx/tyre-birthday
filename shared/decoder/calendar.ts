export interface CivilDate {
  year: number;
  month: number;
  day: number;
}

export interface Span {
  years: number;
  months: number;
}

const MS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;

const toUtc = ({ year, month, day }: CivilDate): number => Date.UTC(year, month - 1, day);

const fromUtc = (ms: number): CivilDate => {
  const date = new Date(ms);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
};

export const civilDateOf = (date: Date): CivilDate => ({
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  day: date.getDate(),
});

export const isAfter = (a: CivilDate, b: CivilDate): boolean => toUtc(a) > toUtc(b);

export const addDays = (date: CivilDate, days: number): CivilDate =>
  fromUtc(toUtc(date) + days * MS_PER_DAY);

export const firstSunday = (year: number): CivilDate => {
  const newYear = { year, month: 1, day: 1 };
  const weekday = new Date(toUtc(newYear)).getUTCDay();
  return addDays(newYear, (DAYS_PER_WEEK - weekday) % DAYS_PER_WEEK);
};

export const sundayOfWeek = (year: number, week: number): CivilDate =>
  addDays(firstSunday(year), DAYS_PER_WEEK * (week - 1));

export const addYears = (date: CivilDate, years: number): CivilDate => {
  const year = date.year + years;
  const lastDayOfMonth = new Date(Date.UTC(year, date.month, 0)).getUTCDate();
  return { year, month: date.month, day: Math.min(date.day, lastDayOfMonth) };
};

export const spanBetween = (from: CivilDate, to: CivilDate): Span => {
  const calendarMonths = (to.year - from.year) * MONTHS_PER_YEAR + (to.month - from.month);
  const completed = calendarMonths - (to.day < from.day ? 1 : 0);
  return { years: Math.floor(completed / MONTHS_PER_YEAR), months: completed % MONTHS_PER_YEAR };
};
