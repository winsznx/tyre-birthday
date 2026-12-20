import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { civilDateOf } from '../../shared/decoder';
import { isPromptVersion, type PromptVersion } from '../../server/prompts';
import { ReaderError, readSidewall } from '../../server/reader';
import type { RunPhoto, RunResult } from '../../shared/types/evidence';
import { outcomeOf } from './score';
import type { GateTruth } from './truth';

const BETWEEN_PHOTOS_MS = 4_000;
const AFTER_REFUSAL_MS = 30_000;

/** Candidate models and the lowest thinking level each accepts, from its Gemini API page. */
const THINKING_LEVELS = {
  'gemini-3.5-flash-lite': 'minimal',
} as const;

export interface EvalSettings {
  apiKey: string;
  model: keyof typeof THINKING_LEVELS;
  promptVersion: PromptVersion;
  thinkingLevel: string;
}

const isCandidate = (model: string): model is EvalSettings['model'] =>
  Object.hasOwn(THINKING_LEVELS, model);

export const evalSettings = (model = '', promptVersion = ''): EvalSettings => {
  process.loadEnvFile('.env.local');
  const apiKey = process.env.GEMINI_API_KEY_EVAL;
  if (!apiKey) throw new Error('GEMINI_API_KEY_EVAL is empty in .env.local');
  if (!isCandidate(model)) {
    throw new Error(`Model must be one of: ${Object.keys(THINKING_LEVELS).join(', ')}`);
  }
  if (!isPromptVersion(promptVersion)) throw new Error(`Unknown prompt version: ${promptVersion}`);
  return { apiKey, model, promptVersion, thinkingLevel: THINKING_LEVELS[model] };
};

interface TimedRead {
  result: RunResult;
  ms: number;
}

const readOnce = async (photo: Uint8Array, settings: EvalSettings): Promise<TimedRead> => {
  const startedAt = performance.now();
  try {
    return await readSidewall(photo, civilDateOf(new Date()), settings);
  } catch (error) {
    if (!(error instanceof ReaderError)) throw error;
    const ms = Math.round(performance.now() - startedAt);
    return { result: { outcome: 'error', reason: error.kind }, ms };
  }
};

const readWithOneRetry = async (photo: Uint8Array, settings: EvalSettings): Promise<TimedRead> => {
  const first = await readOnce(photo, settings);
  if (first.result.outcome !== 'error' || first.result.reason !== 'busy') return first;
  await wait(AFTER_REFUSAL_MS);
  return readOnce(photo, settings);
};

export const runPhotos = async (
  folder: string,
  truth: GateTruth[],
  settings: EvalSettings,
): Promise<RunPhoto[]> => {
  const photos: RunPhoto[] = [];
  for (const [index, { id, true_code: trueCode, mounted, light }] of truth.entries()) {
    if (index > 0) await wait(BETWEEN_PHOTOS_MS);
    const { result, ms } = await readWithOneRetry(
      await readFile(join(folder, `${id}.jpg`)),
      settings,
    );
    const outcome = outcomeOf(trueCode, result);
    console.log(id, trueCode, outcome, JSON.stringify(result), `${ms}ms`);
    photos.push({ id, trueCode, mounted, light, result, outcome, ms });
  }
  return photos;
};

export const gateResultFile = ({
  model,
  promptVersion,
}: Pick<EvalSettings, 'model' | 'promptVersion'>) =>
  `evidence/gate/result-${model}-${promptVersion}.json`;

export const writeRecord = (file: string, record: object): Promise<void> =>
  writeFile(file, `${JSON.stringify(record, null, 2)}\n`);
