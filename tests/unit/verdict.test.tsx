import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EMPTY_CARD } from '../../shared/card/card';
import { decodeTyre } from '../../shared/decoder/index';
import { Verdict } from '../../src/components/reader/Verdict';
import { translator, type Language } from '../../src/i18n';

const TODAY = { year: 2026, month: 12, day: 20 };

const render = (code: string, language: Language = 'en') => {
  const decoded = decodeTyre(code, TODAY);
  if (!decoded.ok) throw new Error(`${code} should decode`);
  return renderToStaticMarkup(
    <Verdict
      tyre={decoded.tyre}
      source="typed"
      card={EMPTY_CARD}
      onAdd={() => undefined}
      onAnother={() => undefined}
      t={translator(language)}
    />,
  ).replaceAll('&#x27;', "'");
};

describe('verdict card', () => {
  it.each([
    [
      '2319',
      [
        '7 years 6 months',
        'Made in week 23 of 2019, the week of 9 June 2019.',
        "Past FRSC's four-year line by 3 years 6 months.",
        'This tyre is in year 8.',
        'Digits typed.',
      ],
    ],
    ['5020', ['6 years', "Past FRSC's four-year line by 2 years."]],
    ['4626', ['1 month', "Inside FRSC's four-year line. 3 years 10 months to go."]],
    ['5026', ['Under 1 month', 'This tyre is in year 1.']],
    ['5320', ['Made in week 53 of 2020, the last week of that year.']],
    ['2314', ['Makers: replace 10 years after manufacture. This tyre is in year 13.']],
    [
      '258',
      [
        'At least 28 years 5 months',
        'Made before July 2000. Week 25 of 1998 at the latest.',
        "Past FRSC's four-year line by at least 24 years 5 months.",
      ],
    ],
  ])('%s', (code, sentences) => {
    const html = render(code);
    sentences.forEach((sentence) => expect(html).toContain(sentence));
  });

  it('keeps English units in Pidgin', () => {
    expect(render('2319', 'pcm')).toContain(
      'E don pass FRSC four-year line with 3 years 6 months.',
    );
  });
});
