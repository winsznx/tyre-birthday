export type CleanError = 'EMPTY' | 'NOT_DIGITS' | 'LENGTH' | 'NO_DATE_IN_TEXT';

export type CleanResult = { ok: true; code: string } | { ok: false; error: CleanError };

const SEPARATORS = /[\s\-.*/]/g;
const ALL_DIGITS = /^\d+$/;
const FOUR_DIGITS_AT_END = /\d{4}$/;

const fail = (error: CleanError): CleanResult => ({ ok: false, error });

export const cleanDateCode = (text: string): CleanResult => {
  const symbols = text.toUpperCase().replace(SEPARATORS, '').replace(/^DOT/, '');

  if (symbols === '') return fail('EMPTY');
  if (ALL_DIGITS.test(symbols)) {
    return symbols.length === 3 || symbols.length === 4
      ? { ok: true, code: symbols }
      : fail('LENGTH');
  }
  if (symbols.length <= 4) return fail('NOT_DIGITS');

  const date = FOUR_DIGITS_AT_END.exec(symbols);
  return date ? { ok: true, code: date[0] } : fail('NO_DATE_IN_TEXT');
};
