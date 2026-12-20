import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { civilDateOf } from '../../shared/decoder';
import { isPromptVersion, type PromptVersion } from '../../server/prompts';
import { ReaderError, readSidewall, type Reading } from '../../server/reader';

const BETWEEN_PHOTOS_MS = 4_000;
const AFTER_REFUSAL_MS = 30_000;

/** The lowest level each model accepts, from its Gemini API page. */
const THINKING_LEVELS = {
  'gemini-3.8-flash': 'low',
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

const readOnce = async (photo: Uint8Array, settings: EvalSettings): Promise<Reading> => {
  const today = civilDateOf(new Date());
  try {
    return await readSidewall(photo, today, settings);
  } catch (error) {
    if (!(error instanceof ReaderError) || error.kind !== 'busy') throw error;
    await wait(AFTER_REFUSAL_MS);
    return readSidewall(photo, today, settings);
  }
};

export async function* readPhotos(folder: string, ids: string[], settings: EvalSettings) {
  for (const [index, id] of ids.entries()) {
    if (index > 0) await wait(BETWEEN_PHOTOS_MS);
    const photo = await readFile(join(folder, `${id}.jpg`));
    yield { id, ...(await readOnce(photo, settings)) };
  }
}
