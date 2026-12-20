import type { ReadAnswer } from '../../shared/types/reader';
import type { PhotoAnswer } from './reader-screen';

/** Longer than the function's own 20 seconds, so its answer arrives first when there is one. */
export const GIVE_UP_AFTER_MS = 25_000;

const OUTCOMES: ReadonlySet<unknown> = new Set<ReadAnswer['outcome']>([
  'read',
  'no_date_code',
  'not_a_tyre',
  'busy',
  'error',
]);

/** The platform answers some failures itself, with a page instead of the function's JSON. */
const isReadAnswer = (value: unknown): value is ReadAnswer =>
  typeof value === 'object' && value !== null && 'outcome' in value && OUTCOMES.has(value.outcome);

export type PhotoSource = 'camera' | 'upload' | 'sample';

/** Resolves to null when the person cancelled. */
export const requestReading = async (
  photo: Blob,
  source: PhotoSource,
  cancelled: AbortSignal,
): Promise<PhotoAnswer | null> => {
  if (!navigator.onLine) return { outcome: 'offline' };
  try {
    const response = await fetch('/api/read', {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg', 'X-TB-Source': source },
      body: photo,
      signal: AbortSignal.any([cancelled, AbortSignal.timeout(GIVE_UP_AFTER_MS)]),
    });
    const answer: unknown = await response.json();
    return isReadAnswer(answer) ? answer : { outcome: 'no_answer' };
  } catch {
    if (cancelled.aborted) return null;
    return navigator.onLine ? { outcome: 'no_answer' } : { outcome: 'offline' };
  }
};
