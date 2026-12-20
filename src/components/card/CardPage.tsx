import { useEffect, useRef, useState } from 'react';
import {
  EMPTY_CARD,
  POSITIONS,
  summarise,
  withoutTyre,
  type CardSummary,
  type Position,
  type VehicleCard,
} from '../../../shared/card/card';
import { civilDateOf, formatShortDate, type CivilDate } from '../../../shared/decoder/index';
import type { Translate } from '../../i18n';
import { setCard, useCard, useCardIsKept, useLanguage } from '../../lib/browser-store';
import { drawCardPicture, PICTURE_HEIGHT, PICTURE_WIDTH } from '../../lib/card-picture';
import { MAX_NAME_LENGTH } from '../../lib/card-storage';
import { sharePicture } from '../../lib/share';
import { ageText, cardLineText, weekValues } from '../../lib/tyre-text';
import './card-page.css';

const PICTURE_NAME = 'tyre-birthday-card.png';

const lastReadOn = ({ tyres }: VehicleCard): CivilDate => {
  const times = Object.values(tyres).map(({ confirmedAt }) => Date.parse(confirmedAt));
  return civilDateOf(new Date(Math.max(...times)));
};

interface RowProps {
  position: Position;
  summary: CardSummary;
  onRemove: () => void;
  t: Translate;
}

const TyreRow = ({ position, summary, onRemove, t }: RowProps) => {
  const tyre = summary.read.find((read) => read.position === position)?.tyre;
  const name = t(`slot.${position}`);
  return (
    <li className="tyre-row">
      <h2 className="tyre-row__position">{name}</h2>
      {tyre ? (
        <>
          <p className="tyre-row__age">{ageText(tyre, t)}</p>
          <p className="tyre-row__detail">
            {t('card.week', weekValues(tyre))}, {cardLineText(tyre, t)}
          </p>
        </>
      ) : (
        <p className="tyre-row__detail">{t('card.notRead')}</p>
      )}
      <div className="tyre-row__actions">
        <a
          className="text-button"
          href={`/read?slot=${position}`}
          aria-label={`${t(tyre ? 'card.replace' : 'card.read')}: ${name}`}
        >
          {t(tyre ? 'card.replace' : 'card.read')}
        </a>
        {tyre && (
          <button
            type="button"
            className="text-button"
            onClick={onRemove}
            aria-label={`${t('card.remove')}: ${name}`}
          >
            {t('card.remove')}
          </button>
        )}
      </div>
    </li>
  );
};

interface PictureProps {
  card: VehicleCard;
  summary: CardSummary;
  t: Translate;
}

const CardPicture = ({ card, summary, t }: PictureProps) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = () => {
    if (!canvas.current) return Promise.resolve();
    return drawCardPicture(canvas.current, {
      name: card.name,
      readOn: lastReadOn(card),
      summary,
      host: window.location.host,
      t,
    });
  };

  useEffect(() => {
    void draw();
  });

  const share = async () => {
    await draw();
    if (canvas.current) await sharePicture(canvas.current, PICTURE_NAME);
  };

  return (
    <>
      <canvas
        ref={canvas}
        className="card-picture"
        width={PICTURE_WIDTH}
        height={PICTURE_HEIGHT}
        role="img"
        aria-label={t('card.summary', { k: summary.pastLine, n: summary.read.length })}
      />
      <button type="button" className="button" onClick={() => void share()}>
        {t('card.share')}
      </button>
    </>
  );
};

const ClearCard = ({ t }: { t: Translate }) => {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="button button--secondary" onClick={() => setAsking(true)}>
        {t('card.clear')}
      </button>
    );
  }
  return (
    <div className="clear-card" role="group" aria-labelledby="clear-question">
      <p id="clear-question">{t('card.clearAsk')}</p>
      <button
        type="button"
        className="button"
        autoFocus
        onClick={() => {
          setCard(EMPTY_CARD);
          setAsking(false);
        }}
      >
        {t('card.clear')}
      </button>
      <button type="button" className="text-button" onClick={() => setAsking(false)}>
        {t('reading.cancel')}
      </button>
    </div>
  );
};

export const CardPage = () => {
  const { language, t } = useLanguage();
  const card = useCard();
  const isKept = useCardIsKept();
  const summary = summarise(card, civilDateOf(new Date()));
  const { read, pastLine, oldest } = summary;

  if (read.length === 0) {
    return (
      <main className="gutter card-page card-page--empty" lang={language}>
        <h1>{t('card.title')}</h1>
        <p>{t('card.empty')}</p>
        <a className="button" href="/read">
          {t('card.first')}
        </a>
      </main>
    );
  }

  return (
    <main className="gutter card-page" lang={language}>
      <div className="card-page__tyres">
        <h1>{t('card.title')}</h1>
        <label className="vehicle-name">
          {t('card.name')}
          <input
            type="text"
            maxLength={MAX_NAME_LENGTH}
            placeholder="Grey Corolla"
            autoComplete="off"
            value={card.name}
            onChange={(event) => setCard({ ...card, name: event.target.value })}
          />
        </label>
        <div className="vehicle-card">
          <ul>
            {POSITIONS.map((position) => (
              <TyreRow
                key={position}
                position={position}
                summary={summary}
                onRemove={() => setCard(withoutTyre(card, position))}
                t={t}
              />
            ))}
          </ul>
          <div className="vehicle-card__summary">
            <p className="vehicle-card__count" aria-live="polite">
              {t('card.summary', { k: pastLine, n: read.length })}
            </p>
            {oldest && (
              <p>
                {t('card.oldest', {
                  position: t(`slot.${oldest.position}`).toLowerCase(),
                  age: ageText(oldest.tyre, t).toLowerCase(),
                })}
              </p>
            )}
            <p className="vehicle-card__date">
              {t('card.readOn', { date: formatShortDate(lastReadOn(card)) })}
            </p>
          </div>
        </div>
        {!isKept && <p role="status">{t('card.noStorage')}</p>}
      </div>
      <div className="card-page__share">
        <CardPicture card={card} summary={summary} t={t} />
        <ClearCard t={t} />
      </div>
    </main>
  );
};
