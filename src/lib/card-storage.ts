import {
  DIGIT_SOURCES,
  EMPTY_CARD,
  POSITIONS,
  type CardTyre,
  type VehicleCard,
} from '../../shared/card/card';

const CARD_KEY = 'tyre-birthday.card';
const DATE_CODE = /^\d{3,4}$/;
export const MAX_NAME_LENGTH = 24;

type BrowserStorage = Pick<Storage, 'getItem' | 'setItem'>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isCardTyre = (value: unknown): value is CardTyre =>
  isRecord(value) &&
  typeof value.code === 'string' &&
  DATE_CODE.test(value.code) &&
  DIGIT_SOURCES.some((source) => source === value.source) &&
  typeof value.confirmedAt === 'string';

const parseCard = (text: string): VehicleCard => {
  const saved: unknown = JSON.parse(text);
  if (!isRecord(saved) || !isRecord(saved.tyres)) return EMPTY_CARD;
  const { name, tyres } = saved;
  return {
    name: typeof name === 'string' ? name.slice(0, MAX_NAME_LENGTH) : '',
    tyres: Object.fromEntries(
      POSITIONS.flatMap((position) => {
        const tyre = tyres[position];
        return isCardTyre(tyre) ? [[position, tyre]] : [];
      }),
    ),
  };
};

/** Takes a getter because some browsers throw on the mere mention of localStorage. */
export const loadCard = (storage: () => BrowserStorage): VehicleCard => {
  try {
    const text = storage().getItem(CARD_KEY);
    return text === null ? EMPTY_CARD : parseCard(text);
  } catch {
    return EMPTY_CARD;
  }
};

/** Returns whether the browser kept the card. */
export const saveCard = (storage: () => BrowserStorage, card: VehicleCard): boolean => {
  try {
    storage().setItem(CARD_KEY, JSON.stringify(card));
    return true;
  } catch {
    return false;
  }
};
