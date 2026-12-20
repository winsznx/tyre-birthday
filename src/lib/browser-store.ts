import { useSyncExternalStore } from 'react';
import { EMPTY_CARD, type VehicleCard } from '../../shared/card/card';
import { LANGUAGES, translator, type Language, type Translate } from '../i18n';
import { loadCard, saveCard } from './card-storage';

const LANGUAGE_KEY = 'tyre-birthday.language';

interface Store<T> {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
}

const createStore = <T>(load: () => T, save: (value: T) => void): Store<T> => {
  let current: { value: T } | undefined;
  const listeners = new Set<() => void>();
  return {
    get: () => (current ??= { value: load() }).value,
    set: (value) => {
      current = { value };
      save(value);
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

const browserStorage = () => window.localStorage;

let cardIsKept = true;

const cardStore = createStore<VehicleCard>(
  () => loadCard(browserStorage),
  (card) => {
    cardIsKept = saveCard(browserStorage, card);
  },
);

const loadLanguage = (): Language => {
  try {
    const saved = browserStorage().getItem(LANGUAGE_KEY);
    return LANGUAGES.find((language) => language === saved) ?? 'en';
  } catch {
    return 'en';
  }
};

const languageStore = createStore<Language>(loadLanguage, (language) => {
  try {
    browserStorage().setItem(LANGUAGE_KEY, language);
  } catch {
    console.info('This browser refused to remember the language');
  }
});

export const getCard = cardStore.get;
export const setCard = cardStore.set;
export const setLanguage = languageStore.set;

export const useCard = (): VehicleCard =>
  useSyncExternalStore(cardStore.subscribe, cardStore.get, () => EMPTY_CARD);

export const useCardIsKept = (): boolean =>
  useSyncExternalStore(
    cardStore.subscribe,
    () => cardIsKept,
    () => true,
  );

export const useLanguage = (): { language: Language; t: Translate } => {
  const language = useSyncExternalStore(
    languageStore.subscribe,
    languageStore.get,
    (): Language => 'en',
  );
  return { language, t: translator(language) };
};
