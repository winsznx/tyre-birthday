import type { PromptVersion } from './prompts.js';

/** Set by the read-rate gate: evidence/gate/decision.md. */
export const READER: { model: string; promptVersion: PromptVersion; thinkingLevel: string } = {
  model: 'gemini-3.5-flash-lite',
  promptVersion: 'p1',
  thinkingLevel: 'minimal',
};

/** Vercel refuses function bodies over 4.5 MB before this code runs, so this must stay below that. */
export const MAX_PHOTO_BYTES = 3_000_000;

export const RATE_LIMIT_WINDOW_SECONDS = 60;
export const RATE_LIMIT_ID = 'read-sidewall';

export const readsEnabled = (): boolean => process.env.READS_ENABLED !== 'false';
