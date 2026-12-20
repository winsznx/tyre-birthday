import type { CivilDate, Span } from './calendar.js';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_LENGTH = 3;

const count = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'}`;

export const isUnderOneMonth = ({ years, months }: Span): boolean => years === 0 && months === 0;

export const formatSpan = (span: Span): string => {
  if (isUnderOneMonth(span)) return 'under 1 month';
  return [
    span.years > 0 ? count(span.years, 'year') : '',
    span.months > 0 ? count(span.months, 'month') : '',
  ]
    .filter(Boolean)
    .join(' ');
};

export const formatDate = ({ year, month, day }: CivilDate): string =>
  `${day} ${MONTH_NAMES[month - 1]} ${year}`;

export const formatWeek = (week: number): string => String(week).padStart(2, '0');

export const formatShortDate = ({ year, month, day }: CivilDate): string =>
  `${day} ${MONTH_NAMES[month - 1]?.slice(0, SHORT_MONTH_LENGTH)} ${year}`;
