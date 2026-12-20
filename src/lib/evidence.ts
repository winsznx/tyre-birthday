import type { ImageMetadata } from 'astro';
import type { GateRun, RunPhoto, RunResult, StreetRun } from '../../shared/types/evidence';
import type { ReadMode } from '../../shared/types/reader';
import { translator } from '../i18n';
import { screenFor } from './reader-screen';

type Photos = Record<string, { default: ImageMetadata }>;

const gateRuns = import.meta.glob<GateRun>('../../evidence/gate/result-*.json', {
  eager: true,
  import: 'default',
});
const streetRuns = import.meta.glob<StreetRun>('../../evidence/street-run.json', {
  eager: true,
  import: 'default',
});
const gatePhotos: Photos = import.meta.glob('../../evidence/gate/*.jpg', { eager: true });
const streetPhotos: Photos = import.meta.glob('../../evidence/street-run/*.jpg', { eager: true });

export const GATE_RUNS: GateRun[] = Object.values(gateRuns);
export const STREET_RUN: StreetRun | undefined = Object.values(streetRuns)[0];

const photoIn = (photos: Photos, folder: string, id: string): ImageMetadata => {
  const photo = photos[`../../evidence/${folder}/${id}.jpg`];
  if (!photo) throw new Error(`evidence/${folder}/${id}.jpg is in the results but not in the repo`);
  return photo.default;
};

export const gatePhoto = (id: string) => photoIn(gatePhotos, 'gate', id);
export const streetPhoto = (id: string) => photoIn(streetPhotos, 'street-run', id);

const OUTCOME_WORDS: Record<RunPhoto['outcome'], string> = {
  correct: 'correct',
  wrong: 'wrong digit',
  missed: 'no code found',
  'correct-none': 'correct, no date here',
  'false-find': 'found a date that is not there',
  'left-out': 'left out',
};

const TRUTH_WORDS: Record<string, string> = {
  'none-on-this-side': 'no date on this side',
  'unreadable-by-eye': 'unreadable by eye',
};

const t = translator('en');

const CONFIRM_TITLES = {
  high: t('confirm.titleHigh'),
  medium: t('confirm.titleMedium'),
  low: t('confirm.titleLow'),
};

export const outcomeWords = ({ outcome }: RunPhoto) => OUTCOME_WORDS[outcome];
export const truthWords = ({ trueCode }: RunPhoto) => TRUTH_WORDS[trueCode] ?? trueCode;
export const isMiss = ({ outcome }: RunPhoto) =>
  outcome === 'wrong' || outcome === 'missed' || outcome === 'false-find';

const ERROR_WORDS = {
  busy: 'refused, Google was busy',
  timeout: 'no answer in 20 seconds',
  model: 'the model failed',
};

export const returnedWords = ({ result }: RunPhoto): string => {
  if (result.outcome === 'read') return result.dateCode;
  if (result.outcome === 'error') return ERROR_WORDS[result.reason];
  return result.outcome === 'not_a_tyre' ? 'not a tyre' : result.problem.replaceAll('_', ' ');
};

export const confidenceWords = ({ result }: RunPhoto): string =>
  result.outcome === 'read' ? result.confidence : 'none';

const answerFor = (result: RunResult) => {
  if (result.outcome === 'read') return { ...result, model: '', promptVersion: '', ms: 0 };
  if (result.outcome !== 'error') return result;
  return result.reason === 'busy'
    ? ({ outcome: 'busy', scope: 'service' } as const)
    : ({ outcome: 'error', reason: result.reason } as const);
};

/** Runs the same rules as the app, so this can't drift from what a person would have seen. */
export const shownWords = ({ result }: RunPhoto, mode: ReadMode): string => {
  const screen = screenFor(answerFor(result), mode);
  if (screen.screen === 'capture') return t(screen.message);
  const boxes = screen.variant === 'low' ? 'with empty boxes' : `with ${screen.dateCode} filled in`;
  return `"${CONFIRM_TITLES[screen.variant]}", ${boxes}.`;
};

export const secondsWords = (ms: number) => (ms / 1000).toFixed(1);
