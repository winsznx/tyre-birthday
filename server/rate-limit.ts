import { checkRateLimit } from '@vercel/firewall';
import { RATE_LIMIT_ID } from './settings.js';

const LIMITER_TIMEOUT_MS = 1_000;

/**
 * Counts this caller against the rule in the Vercel Firewall. A limiter that fails or is missing
 * lets the read through: the model provider's own quota still caps the cost.
 */
export const isOverLimit = async (request: Request): Promise<boolean> => {
  try {
    const { rateLimited, error } = await checkRateLimit(RATE_LIMIT_ID, {
      request,
      timeout: LIMITER_TIMEOUT_MS,
    });
    if (error === 'not-found') console.error(`Firewall rule ${RATE_LIMIT_ID} is not published`);
    return rateLimited;
  } catch (error) {
    console.error('Rate limit check failed', error instanceof Error ? error.name : 'unknown');
    return false;
  }
};
