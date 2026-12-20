import type { Outcome, RunResult, Score } from '../../shared/types/evidence';
import type { ReadMode } from '../../shared/types/reader';
import { NO_DATE_HERE, UNREADABLE } from './truth';

export interface ScoredRead {
  outcome: Outcome;
  result: RunResult;
}

const PHOTO_FIRST_RATE = 0.8;
const PHOTO_CHECK_RATE = 0.5;
const LEAST_TRUSTING_FIRST: ReadMode[] = ['typed-first', 'photo-check', 'photo-first'];

export const outcomeOf = (trueCode: string, result: RunResult): Outcome => {
  const found = result.outcome === 'read';
  if (trueCode === UNREADABLE) return 'left-out';
  if (trueCode === NO_DATE_HERE) {
    if (result.outcome === 'error') return 'left-out';
    return found ? 'false-find' : 'correct-none';
  }
  if (!found) return 'missed';
  return result.dateCode === trueCode ? 'correct' : 'wrong';
};

export const scoreReads = (reads: ScoredRead[]): Score => {
  const count = (outcome: Outcome, matches: (result: RunResult) => boolean = () => true) =>
    reads.filter((read) => read.outcome === outcome && matches(read.result)).length;

  const correct = count('correct');
  const wrong = count('wrong');
  const missed = count('missed');
  const dated = correct + wrong + missed;
  return {
    dated,
    correct,
    wrong,
    missed,
    confidentWrong: count('wrong', (r) => r.outcome === 'read' && r.confidence !== 'low'),
    correctNone: count('correct-none'),
    falseFind: count('false-find'),
    falseFindHigh: count('false-find', (r) => r.outcome === 'read' && r.confidence === 'high'),
    leftOut: count('left-out'),
    readRate: dated === 0 ? 0 : correct / dated,
  };
};

export const modeFor = ({ readRate, confidentWrong, falseFindHigh }: Score): ReadMode => {
  if (readRate < PHOTO_CHECK_RATE || confidentWrong >= 2 || falseFindHigh > 0) return 'typed-first';
  return readRate >= PHOTO_FIRST_RATE && confidentWrong === 0 ? 'photo-first' : 'photo-check';
};

export const leastTrusting = (...modes: ReadMode[]): ReadMode =>
  LEAST_TRUSTING_FIRST.find((mode) => modes.includes(mode)) ?? 'typed-first';

export const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const [low = 0, high = low] = sorted.slice(Math.ceil(middle) - 1, Math.floor(middle) + 1);
  return Math.round((low + high) / 2);
};
