import { decodeTyre, type CivilDate } from '../shared/decoder/index.js';
import type { CheckedReading, Confidence, DateBox, NoDateProblem } from '../shared/types/reader.js';
import type { ModelAnswer } from './model-answer.js';

const ALLOWED_TIN_SYMBOLS = /^[ABCDEFHJKLMNPRTUVWXY0-9]+$/;
const BOX_SCALE = 1000;

const noDate = (problem: NoDateProblem): CheckedReading => ({ outcome: 'no_date_code', problem });

const problemFrom = (problem: ModelAnswer['problem']): NoDateProblem =>
  problem === 'none' || problem === 'not_a_tyre' ? 'no_date_code_visible' : problem;

const checkedConfidence = (
  reported: Confidence,
  dateCode: string,
  tin: string,
  today: CivilDate,
): Confidence => {
  if (dateCode.length === 3 || !decodeTyre(dateCode, today).ok) return 'low';
  const tinDisagrees = tin !== '' && (!tin.endsWith(dateCode) || !ALLOWED_TIN_SYMBOLS.test(tin));
  return tinDisagrees && reported === 'high' ? 'medium' : reported;
};

const checkedBox = (edges: number[]): DateBox | null => {
  const onScale = edges.every((n) => Number.isInteger(n) && n >= 0 && n <= BOX_SCALE);
  if (edges.length !== 4 || !onScale) return null;
  const [ymin, xmin, ymax, xmax] = edges as [number, number, number, number];
  return ymin < ymax && xmin < xmax ? { ymin, xmin, ymax, xmax } : null;
};

export const checkModelAnswer = (answer: ModelAnswer, today: CivilDate): CheckedReading => {
  if (!answer.is_tyre) return { outcome: 'not_a_tyre' };
  if (!answer.date_code_found || answer.date_code === '') {
    return noDate(problemFrom(answer.problem));
  }

  const dateCode = answer.date_code.replace(/\D/g, '');
  if (dateCode.length !== 3 && dateCode.length !== 4) return noDate('code_cut_off');

  const tin = answer.tin_text.replace(/\s/g, '').toUpperCase();
  return {
    outcome: 'read',
    dateCode,
    confidence: checkedConfidence(answer.confidence, dateCode, tin, today),
    box: checkedBox(answer.box_2d),
    tin: ALLOWED_TIN_SYMBOLS.test(tin) ? tin : null,
  };
};
