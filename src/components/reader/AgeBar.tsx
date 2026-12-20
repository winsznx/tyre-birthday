import { formatSpan, FRSC_LINE_YEARS, type Span } from '../../../shared/decoder/index';
import type { Translate } from '../../i18n';
import './age-bar.css';

const AXIS_YEARS = 12;
const MAKERS_FROM = 5;
const MAKERS_TO = 10;
const NUMBERED_YEARS = [0, FRSC_LINE_YEARS, MAKERS_TO];
const YEARS = Array.from({ length: AXIS_YEARS + 1 }, (_, year) => year);

const percent = (years: number): string => `${(years / AXIS_YEARS) * 100}%`;

interface AgeBarProps {
  age: Span;
  atLeast?: boolean;
  t: Translate;
}

export const AgeBar = ({ age, atLeast = false, t }: AgeBarProps) => {
  const years = age.years + age.months / 12;
  const offAxis = years >= AXIS_YEARS;
  const at = percent(Math.min(years, AXIS_YEARS));
  const spoken = `${atLeast ? 'at least ' : ''}${formatSpan(age)}`;

  return (
    <div
      className="age-bar"
      role="img"
      aria-label={`Age ${spoken}. FRSC's line at ${FRSC_LINE_YEARS} years. Makers' range ${MAKERS_FROM} to ${MAKERS_TO} years.`}
    >
      <span className="age-bar__frsc-label" style={{ width: percent(FRSC_LINE_YEARS) }}>
        {t('bar.frsc')}
      </span>
      <span
        className="age-bar__makers"
        style={{ left: percent(MAKERS_FROM), width: percent(MAKERS_TO - MAKERS_FROM) }}
      >
        {t('bar.makers')}
      </span>
      <span className="age-bar__frsc-line" style={{ left: percent(FRSC_LINE_YEARS) }} />
      <span className="age-bar__axis" />
      {YEARS.map((year) => (
        <span key={year} className="age-bar__tick" style={{ left: percent(year) }}>
          {NUMBERED_YEARS.includes(year) ? <b>{year}</b> : null}
        </span>
      ))}
      <span className="age-bar__dot" style={{ left: at }} />
      <span className="age-bar__this" style={{ '--at': at } as React.CSSProperties}>
        {t('bar.this')}
        {offAxis ? ` ${AXIS_YEARS}+` : ''}
      </span>
    </div>
  );
};
