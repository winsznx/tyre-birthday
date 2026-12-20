import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AgeBar } from '../../src/components/reader/AgeBar';
import { translator } from '../../src/i18n';

const render = (years: number, months: number) =>
  renderToStaticMarkup(<AgeBar age={{ years, months }} t={translator('en')} />);

describe('age bar', () => {
  it('says the age and both reference lines in words', () => {
    expect(render(7, 6)).toContain(
      'aria-label="Age 7 years 6 months. FRSC&#x27;s line at 4 years. Makers&#x27; range 5 to 10 years."',
    );
  });

  it('places the dot at the age in years and months', () => {
    expect(render(7, 6)).toContain('class="age-bar__dot" style="left:62.5%"');
  });

  it('keeps a tyre past the axis at the right end, marked 12+', () => {
    expect(render(17, 11)).toContain('class="age-bar__dot" style="left:100%"');
    expect(render(17, 11)).toContain('this tyre 12+');
    expect(render(11, 11)).not.toContain('12+');
  });
});
