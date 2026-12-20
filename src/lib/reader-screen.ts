import type {
  Confidence,
  DateBox,
  NoDateProblem,
  ReadAnswer,
  ReadMode,
} from '../../shared/types/reader';
import type { StringKey } from '../i18n';

const FOUR_DIGITS = 4;

/** What the phone itself can say when the function never answered. */
export type PhotoAnswer = ReadAnswer | { outcome: 'offline' } | { outcome: 'no_answer' };

export interface ConfirmScreen {
  screen: 'confirm';
  variant: Confidence;
  dateCode: string;
  box: DateBox | null;
}

export interface CaptureScreen {
  screen: 'capture';
  message: StringKey;
  next: 'retake' | 'try-again' | 'type';
  /** A sample photo has a saved reading to fall back on when the reader can't answer. */
  readerUnavailable: boolean;
}

const PROBLEM_MESSAGES: Record<NoDateProblem, StringKey> = {
  no_date_code_visible: 'err.noCode',
  partial_code_only: 'err.partial',
  too_dark: 'err.dark',
  too_blurry: 'err.blur',
  glare: 'err.glare',
  code_cut_off: 'err.noCode',
};

const variantFor = (confidence: Confidence, dateCode: string, mode: ReadMode): Confidence => {
  if (mode === 'typed-first' || dateCode.length < FOUR_DIGITS) return 'low';
  return mode === 'photo-check' && confidence === 'high' ? 'medium' : confidence;
};

const photoProblem = (message: StringKey): CaptureScreen => ({
  screen: 'capture',
  message,
  next: 'retake',
  readerUnavailable: false,
});

const noReader = (message: StringKey, next: CaptureScreen['next']): CaptureScreen => ({
  screen: 'capture',
  message,
  next,
  readerUnavailable: true,
});

export const screenFor = (answer: PhotoAnswer, mode: ReadMode): ConfirmScreen | CaptureScreen => {
  switch (answer.outcome) {
    case 'read': {
      const { dateCode, confidence, box } = answer;
      return { screen: 'confirm', variant: variantFor(confidence, dateCode, mode), dateCode, box };
    }
    case 'no_date_code':
      return photoProblem(PROBLEM_MESSAGES[answer.problem]);
    case 'not_a_tyre':
      return photoProblem('err.notTyre');
    case 'busy':
      return noReader(answer.scope === 'you' ? 'err.busyYou' : 'err.busyService', 'type');
    case 'offline':
      return noReader('err.offline', 'type');
    case 'error':
    case 'no_answer':
      return noReader('err.noAnswer', 'try-again');
  }
};
