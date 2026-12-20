import { POSITIONS } from '../../../shared/card/card';
import { LANGUAGES, type Language } from '../../i18n';
import { setLanguage, useCard, useLanguage } from '../../lib/browser-store';
import './top-bar.css';

const LANGUAGE_NAMES: Record<Language, string> = { en: 'EN', pcm: 'Pidgin' };

export const TopBar = ({ bilingual }: { bilingual: boolean }) => {
  const { language, t } = useLanguage();
  const { tyres } = useCard();
  const filled = POSITIONS.filter((position) => tyres[position]).length;

  return (
    <header className="top-bar gutter">
      <a className="wordmark" href="/">
        Tyre Birthday
      </a>
      <nav className="top-bar__links">
        {bilingual && (
          <span className="language" role="group" aria-label="Language">
            {LANGUAGES.map((option) => (
              <button
                key={option}
                type="button"
                className="text-button"
                lang={option}
                aria-pressed={option === language}
                onClick={() => setLanguage(option)}
              >
                {LANGUAGE_NAMES[option]}
              </button>
            ))}
          </span>
        )}
        <a className="text-button" href="/card">
          {t('nav.card', { n: filled })}
        </a>
      </nav>
    </header>
  );
};
