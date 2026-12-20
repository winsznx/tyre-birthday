import { describe, expect, it } from 'vitest';
import {
  EMPTY_CARD,
  POSITIONS,
  summarise,
  withoutTyre,
  withTyre,
  type CardTyre,
  type VehicleCard,
} from '../../shared/card/card';
import { loadCard, saveCard } from '../../src/lib/card-storage';

const TODAY = { year: 2026, month: 12, day: 20 };
const tyre = (code: string): CardTyre => ({
  code,
  source: 'typed',
  confirmedAt: '2026-12-20T09:00:00.000Z',
});

const memory = () => {
  const items = new Map<string, string>();
  return () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
};
const refused = () => {
  throw new Error('storage refused');
};

describe('card summary', () => {
  it('is empty for a card with no tyres', () => {
    expect(summarise(EMPTY_CARD, TODAY)).toEqual({ read: [], pastLine: 0, oldest: null });
  });

  it('counts the tyres past the line and names the oldest', () => {
    const card: VehicleCard = {
      name: '',
      tyres: { fl: tyre('2319'), fr: tyre('0126'), rl: tyre('4117'), rr: tyre('5323') },
    };
    const { read, pastLine, oldest } = summarise(card, TODAY);
    expect([read.length, pastLine, oldest?.position]).toEqual([4, 2, 'rl']);
    expect(oldest?.tyre.age).toEqual({ years: 9, months: 2 });
  });

  it('handles a full card and keeps the first of two equal tyres as oldest', () => {
    const card = POSITIONS.reduce((c, p) => withTyre(c, p, tyre('2319')), EMPTY_CARD);
    expect(summarise(card, TODAY)).toMatchObject({ pastLine: 5, oldest: { position: 'fl' } });
  });

  it('removes one tyre and leaves the rest', () => {
    const card = withTyre(withTyre(EMPTY_CARD, 'fl', tyre('2319')), 'sp', tyre('0126'));
    expect(Object.keys(withoutTyre(card, 'fl').tyres)).toEqual(['sp']);
  });
});

describe('card storage', () => {
  it('survives a reload', () => {
    const storage = memory();
    const card = withTyre({ name: 'Grey Corolla', tyres: {} }, 'rr', tyre('2319'));
    expect(saveCard(storage, card)).toBe(true);
    expect(loadCard(storage)).toEqual(card);
  });

  it('reports a browser that refuses storage', () => {
    expect(loadCard(refused)).toEqual(EMPTY_CARD);
    expect(saveCard(refused, EMPTY_CARD)).toBe(false);
  });

  it.each([
    ['broken text', '{'],
    ['another shape', '[]'],
    ['a bad code', '{"name":1,"tyres":{"fl":{"code":"<b>","source":"typed","confirmedAt":""}}}'],
  ])('falls back to an empty card on %s', (_name, text) => {
    expect(loadCard(() => ({ getItem: () => text, setItem: () => undefined }))).toEqual(EMPTY_CARD);
  });
});
