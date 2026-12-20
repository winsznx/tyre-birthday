import { Buffer } from 'node:buffer';
import { GoogleGenAI } from '@google/genai';
import type { CivilDate } from '../shared/decoder/index.js';
import type { CheckedReading } from '../shared/types/reader.js';
import { checkModelAnswer } from './checks.js';
import { modelAnswerJsonSchema, modelAnswerSchema, type ModelAnswer } from './model-answer.js';
import { systemInstruction, USER_TEXT, type PromptVersion } from './prompts.js';

export const MODEL_TIME_LIMIT_MS = 20_000;

const QUOTA_USED_UP = 429;
const OVERLOADED = 503;

export interface ReaderSettings {
  apiKey: string;
  model: string;
  promptVersion: PromptVersion;
  thinkingLevel: string;
  timeLimitMs?: number;
  fetch?: typeof fetch;
}

export interface Reading {
  result: CheckedReading;
  ms: number;
  tokens: { input: number; output: number; thought: number };
}

export class ReaderError extends Error {
  constructor(
    readonly kind: 'busy' | 'timeout' | 'model',
    options?: ErrorOptions,
  ) {
    super(`Reader failed: ${kind}`, options);
    this.name = 'ReaderError';
  }
}

/** Rejects on time even when the network layer loses track of the abort signal. */
const withTimeLimit = async <T>(
  limitMs: number,
  work: (signal: AbortSignal) => Promise<T>,
): Promise<T> => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expiry = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new ReaderError('timeout'));
      controller.abort();
    }, limitMs);
  });
  try {
    return await Promise.race([work(controller.signal), expiry]);
  } finally {
    clearTimeout(timer);
  }
};

const isBusy = (error: unknown): boolean =>
  error instanceof Error &&
  'status' in error &&
  (error.status === QUOTA_USED_UP || error.status === OVERLOADED);

const parseAnswer = (text: string | undefined): ModelAnswer => {
  try {
    return modelAnswerSchema.parse(JSON.parse(text ?? ''));
  } catch (cause) {
    throw new ReaderError('model', { cause });
  }
};

export const readSidewall = async (
  jpeg: Uint8Array,
  today: CivilDate,
  settings: ReaderSettings,
): Promise<Reading> => {
  const client = new GoogleGenAI({
    apiKey: settings.apiKey,
    ...(settings.fetch && { httpOptions: { fetch: settings.fetch } }),
  });
  const startedAt = Date.now();

  const interaction = await withTimeLimit(settings.timeLimitMs ?? MODEL_TIME_LIMIT_MS, (signal) =>
    client.interactions.create(
      {
        model: settings.model,
        system_instruction: systemInstruction(settings.promptVersion),
        input: [
          { type: 'text', text: USER_TEXT },
          {
            type: 'image',
            data: Buffer.from(jpeg).toString('base64'),
            mime_type: 'image/jpeg',
            resolution: 'high',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: modelAnswerJsonSchema,
        },
        generation_config: { thinking_level: settings.thinkingLevel },
        // Google keeps every request, photo included, unless told not to.
        store: false,
        automatic_continuation: false,
      },
      { signal, retries: { strategy: 'none' } },
    ),
  ).catch((cause: unknown) => {
    if (cause instanceof ReaderError) throw cause;
    throw new ReaderError(isBusy(cause) ? 'busy' : 'model', { cause });
  });

  return {
    result: checkModelAnswer(parseAnswer(interaction.output_text), today),
    ms: Date.now() - startedAt,
    tokens: {
      input: interaction.usage?.total_input_tokens ?? 0,
      output: interaction.usage?.total_output_tokens ?? 0,
      thought: interaction.usage?.total_thought_tokens ?? 0,
    },
  };
};
