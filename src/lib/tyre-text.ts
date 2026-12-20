import {
  formatDate,
  formatSpan,
  formatWeek,
  isUnderOneMonth,
  type DecodedTyre,
  type Span,
} from '../../shared/decoder/index';
import type { Translate } from '../i18n';

const MAKERS_REPLACE_YEARS = 10;

export const weekValues = ({ week, year }: DecodedTyre) => ({ ww: formatWeek(week), yyyy: year });

export const ageText = (tyre: DecodedTyre, t: Translate): string => {
  if (tyre.beforeJuly2000) return t('verdict.atLeast', { age: formatSpan(tyre.age) });
  return isUnderOneMonth(tyre.age) ? t('verdict.under') : formatSpan(tyre.age);
};

/** A three-digit code gives a minimum age, so every span counted from it is a minimum too. */
export const spanText = (span: Span, tyre: DecodedTyre): string =>
  tyre.beforeJuly2000 ? `at least ${formatSpan(span)}` : formatSpan(span);

export const madeText = (tyre: DecodedTyre, t: Translate): string => {
  const values = weekValues(tyre);
  if (tyre.beforeJuly2000) return t('verdict.pre2000', values);
  if (tyre.lastWeekOfYear) return t('verdict.madeLast', values);
  return t('verdict.made', { ...values, date: formatDate(tyre.codeDate) });
};

export const frscText = (tyre: DecodedTyre, t: Translate): string =>
  t(tyre.frscLine.side === 'past' ? 'verdict.past' : 'verdict.inside', {
    span: spanText(tyre.frscLine.span, tyre),
  });

export const makersText = (tyre: DecodedTyre, t: Translate): string =>
  t(tyre.age.years >= MAKERS_REPLACE_YEARS ? 'verdict.makersPast' : 'verdict.makers', {
    n: tyre.yearOfLife,
  });

export const cardLineText = (tyre: DecodedTyre, t: Translate): string =>
  tyre.frscLine.side === 'past'
    ? t('card.past', { span: spanText(tyre.frscLine.span, tyre) })
    : t('card.inside');
