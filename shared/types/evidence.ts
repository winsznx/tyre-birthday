import type { CheckedReading, ReadMode } from './reader.js';

export type Outcome = 'correct' | 'wrong' | 'missed' | 'correct-none' | 'false-find' | 'left-out';

/** A run records a reader failure as the person would meet it: no digits came back. */
export type RunResult = CheckedReading | { outcome: 'error'; reason: 'busy' | 'timeout' | 'model' };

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

export interface RunPhoto {
  id: string;
  trueCode: string;
  mounted: 'fitted' | 'loose';
  light: 'day' | 'night';
  result: RunResult;
  outcome: Outcome;
  ms: number;
}

export interface GateRun {
  model: string;
  promptVersion: string;
  thinkingLevel: string;
  ranAt: string;
  score: Score;
  mode: ReadMode;
  photos: RunPhoto[];
}

export interface StreetPhoto extends RunPhoto {
  place: string;
}

export interface StreetRun extends Omit<GateRun, 'photos'> {
  placePhrase: string;
  tyres: number;
  /** Photos whose true digits decode to a date, whatever the reader returned. */
  decoded: number;
  pastLine: number;
  medianMs: number;
  photos: StreetPhoto[];
}
