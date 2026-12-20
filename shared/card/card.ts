import { decodeTyre, isAfter, type CivilDate, type DecodedTyre } from '../decoder/index.js';

export const POSITIONS = ['fl', 'fr', 'rl', 'rr', 'sp'] as const;
export type Position = (typeof POSITIONS)[number];

export const DIGIT_SOURCES = ['photo', 'typed', 'sample', 'link'] as const;
export type DigitSource = (typeof DIGIT_SOURCES)[number];

export interface CardTyre {
  code: string;
  source: DigitSource;
  confirmedAt: string;
}

export interface VehicleCard {
  name: string;
  tyres: Partial<Record<Position, CardTyre>>;
}

export interface ReadTyre {
  position: Position;
  tyre: DecodedTyre;
}

export interface CardSummary {
  read: ReadTyre[];
  pastLine: number;
  oldest: ReadTyre | null;
}

export const EMPTY_CARD: VehicleCard = { name: '', tyres: {} };

export const withTyre = (card: VehicleCard, position: Position, tyre: CardTyre): VehicleCard => ({
  ...card,
  tyres: { ...card.tyres, [position]: tyre },
});

export const withoutTyre = (card: VehicleCard, position: Position): VehicleCard => {
  const { [position]: _removed, ...tyres } = card.tyres;
  return { ...card, tyres };
};

export const summarise = (card: VehicleCard, today: CivilDate): CardSummary => {
  const read = POSITIONS.flatMap((position): ReadTyre[] => {
    const entry = card.tyres[position];
    const decoded = entry && decodeTyre(entry.code, today);
    return decoded?.ok ? [{ position, tyre: decoded.tyre }] : [];
  });
  return {
    read,
    pastLine: read.filter(({ tyre }) => tyre.frscLine.side === 'past').length,
    oldest: read.reduce<ReadTyre | null>(
      (oldest, next) =>
        !oldest || isAfter(oldest.tyre.codeDate, next.tyre.codeDate) ? next : oldest,
      null,
    ),
  };
};
