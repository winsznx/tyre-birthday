import { describe, expect, it } from 'vitest';
import type { Confidence, ReadMode } from '../../shared/types/reader';
import { screenFor } from '../../src/lib/reader-screen';

const read = (confidence: Confidence, dateCode = '2319') => ({
  outcome: 'read' as const,
  dateCode,
  confidence,
  box: null,
  tin: null,
  model: 'test-model',
  promptVersion: 'p1',
  ms: 1,
});

describe('which confirm screen a read opens', () => {
  it.each<[ReadMode, Confidence, Confidence]>([
    ['photo-first', 'high', 'high'],
    ['photo-first', 'medium', 'medium'],
    ['photo-first', 'low', 'low'],
    ['photo-check', 'high', 'medium'],
    ['photo-check', 'medium', 'medium'],
    ['photo-check', 'low', 'low'],
    ['typed-first', 'high', 'low'],
    ['typed-first', 'medium', 'low'],
    ['typed-first', 'low', 'low'],
  ])('%s with %s confidence opens %s', (mode, confidence, variant) => {
    expect(screenFor(read(confidence), mode)).toMatchObject({ screen: 'confirm', variant });
  });

  it('asks the person to type every three-digit code', () => {
    expect(screenFor(read('high', '258'), 'photo-first')).toMatchObject({ variant: 'low' });
  });
});

describe('what the capture screen says otherwise', () => {
  it.each([
    ['no_date_code_visible', 'err.noCode'],
    ['code_cut_off', 'err.noCode'],
    ['partial_code_only', 'err.partial'],
    ['too_dark', 'err.dark'],
    ['too_blurry', 'err.blur'],
    ['glare', 'err.glare'],
  ] as const)('%s', (problem, message) => {
    expect(screenFor({ outcome: 'no_date_code', problem }, 'photo-first')).toEqual({
      screen: 'capture',
      message,
      next: 'retake',
      readerUnavailable: false,
    });
  });

  it.each([
    [{ outcome: 'not_a_tyre' }, 'err.notTyre', 'retake', false],
    [{ outcome: 'busy', scope: 'you' }, 'err.busyYou', 'type', true],
    [{ outcome: 'busy', scope: 'service' }, 'err.busyService', 'type', true],
    [{ outcome: 'offline' }, 'err.offline', 'type', true],
    [{ outcome: 'no_answer' }, 'err.noAnswer', 'try-again', true],
    [{ outcome: 'error', reason: 'model' }, 'err.noAnswer', 'try-again', true],
    [{ outcome: 'error', reason: 'timeout' }, 'err.noAnswer', 'try-again', true],
  ] as const)('%j', (answer, message, next, readerUnavailable) => {
    expect(screenFor(answer, 'photo-first')).toEqual({
      screen: 'capture',
      message,
      next,
      readerUnavailable,
    });
  });
});
