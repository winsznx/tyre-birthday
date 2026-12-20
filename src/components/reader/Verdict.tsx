import { useState } from 'react';
import {
  POSITIONS,
  type DigitSource,
  type Position,
  type VehicleCard,
} from '../../../shared/card/card';
import type { DecodedTyre } from '../../../shared/decoder/index';
import type { StringKey, Translate } from '../../i18n';
import { shareText } from '../../lib/share';
import { ageText, frscText, madeText, makersText, weekValues } from '../../lib/tyre-text';
import { AgeBar } from './AgeBar';
import './verdict.css';

const SOURCE_LINES: Record<DigitSource, StringKey> = {
  photo: 'verdict.srcPhoto',
  typed: 'verdict.srcTyped',
  sample: 'verdict.srcSample',
  link: 'verdict.srcLink',
};

interface SlotPickerProps {
  card: VehicleCard;
  preferred: Position | undefined;
  onPick: (position: Position) => void;
  t: Translate;
}

const SlotPicker = ({ card, preferred = POSITIONS[0], onPick, t }: SlotPickerProps) => (
  <div className="slot-picker" role="group" aria-label={t('verdict.add')}>
    {POSITIONS.map((position) => {
      const taken = card.tyres[position];
      return (
        <button
          key={position}
          type="button"
          className="slot-picker__slot"
          autoFocus={position === preferred}
          onClick={() => onPick(position)}
        >
          <span>{t(`slot.${position}`)}</span>
          {taken && (
            <span className="slot-picker__taken">
              {taken.code} {t('card.replace')}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

interface VerdictProps {
  tyre: DecodedTyre;
  source: DigitSource;
  card: VehicleCard;
  /** The slot the person came from, when they started on the vehicle card. */
  preferredSlot?: Position | undefined;
  onAdd: (position: Position) => void;
  onAnother: () => void;
  t: Translate;
}

export const Verdict = ({
  tyre,
  source,
  card,
  preferredSlot,
  onAdd,
  onAnother,
  t,
}: VerdictProps) => {
  const [picking, setPicking] = useState(false);
  const [copied, setCopied] = useState(false);
  const age = ageText(tyre, t);

  const share = async () => {
    const url = new URL(`/read?code=${tyre.code}`, window.location.origin).href;
    const result = await shareText(
      t('verdict.shareText', { ...weekValues(tyre), age: age.toLowerCase(), url }),
    );
    setCopied(result === 'copied');
  };

  return (
    <article className="verdict">
      <div className="verdict__age">
        <p className="label">{t('verdict.label')}</p>
        <h1>{age}</h1>
        <p>{madeText(tyre, t)}</p>
      </div>
      <div className="verdict__lines">
        <AgeBar age={tyre.age} atLeast={tyre.beforeJuly2000} t={t} />
        <p className="verdict__frsc">{frscText(tyre, t)}</p>
        <p>{makersText(tyre, t)}</p>
        <p>
          <a href="/method">{t('verdict.how')}</a>
        </p>
        <p className="verdict__source">{t(SOURCE_LINES[source])}</p>
      </div>
      <div className="verdict__actions">
        {picking ? (
          <SlotPicker card={card} preferred={preferredSlot} onPick={onAdd} t={t} />
        ) : (
          <button type="button" className="button" onClick={() => setPicking(true)}>
            {t('verdict.add')}
          </button>
        )}
        <button type="button" className="button button--secondary" onClick={onAnother}>
          {t('verdict.another')}
        </button>
        <button type="button" className="text-button" onClick={() => void share()}>
          {t('verdict.share')}
        </button>
        <p className="verdict__copied" role="status">
          {copied && t('verdict.copied')}
        </p>
      </div>
    </article>
  );
};
