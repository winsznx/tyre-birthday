import type { CheckedReading } from '../../shared/types/reader';
import { NO_DATE_HERE, UNREADABLE } from './truth';

export type Outcome = 'correct' | 'wrong' | 'missed' | 'correct-none' | 'false-find' | 'left-out';

export type ReadMode = 'photo-first' | 'photo-check' | 'typed-first';

export interface ScoredRead {
  outcome: Outcome;
  result: CheckedReading;
}

export interface Score {
  dated: number;
  correct: number;
  wrong: number;
  missed: number;
  confidentWrong: number;
  correctNone: number;
  falseFind: number;
  falseFindHigh: number;
  leftOut: number;
  readRate: number;
}

const PHOTO_FIRST_RATE = 0.8;
const PHOTO_CHECK_RATE = 0.5;

export const outcomeOf = (trueCode: string, result: CheckedReading): Outcome => {
  const found = result.outcome === 'read';
  if (trueCode === UNREADABLE) return 'left-out';
  if (trueCode === NO_DATE_HERE) return found ? 'false-find' : 'correct-none';
  if (!found) return 'missed';
  return result.dateCode === trueCode ? 'correct' : 'wrong';
};

export const scoreReads = (reads: ScoredRead[]): Score => {
  const count = (outcome: Outcome, matches: (result: CheckedReading) => boolean = () => true) =>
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
