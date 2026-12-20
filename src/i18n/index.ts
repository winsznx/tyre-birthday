import { en, type StringKey } from './en';
import { pcm } from './pcm';

export type { StringKey };

export const LANGUAGES = ['en', 'pcm'] as const;
export type Language = (typeof LANGUAGES)[number];

export type Translate = (key: StringKey, values?: Record<string, string | number>) => string;

const STRINGS: Record<Language, Record<StringKey, string>> = { en, pcm };

export const translator =
  (language: Language): Translate =>
  (key, values = {}) =>
    STRINGS[language][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      String(values[name] ?? placeholder),
    );
