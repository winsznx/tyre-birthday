export const CONFIDENCE_LEVELS = ['high', 'medium', 'low'] as const;
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

/** What the read-rate gate decided: how far the app trusts a photo read. */
export type ReadMode = 'photo-first' | 'photo-check' | 'typed-first';

export const NO_DATE_PROBLEMS = [
  'no_date_code_visible',
  'partial_code_only',
  'too_dark',
  'too_blurry',
  'glare',
  'code_cut_off',
] as const;
export type NoDateProblem = (typeof NO_DATE_PROBLEMS)[number];

/** Edges on a 0 to 1000 scale of the photo that was sent. */
export interface DateBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface DateReading {
  outcome: 'read';
  dateCode: string;
  confidence: Confidence;
  box: DateBox | null;
  tin: string | null;
}

export type CheckedReading =
  DateReading | { outcome: 'no_date_code'; problem: NoDateProblem } | { outcome: 'not_a_tyre' };

export interface ReadingProvenance {
  model: string;
  promptVersion: string;
  ms: number;
}

export type ReadAnswer =
  | (DateReading & ReadingProvenance)
  | Exclude<CheckedReading, DateReading>
  | { outcome: 'busy'; scope: 'you' | 'service' }
  | { outcome: 'error'; reason: 'empty' | 'origin' | 'too_large' | 'type' | 'model' | 'timeout' };
