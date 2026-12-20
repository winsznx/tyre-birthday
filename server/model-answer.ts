import { z } from 'zod';
import { CONFIDENCE_LEVELS, NO_DATE_PROBLEMS } from '../shared/types/reader.js';

const PROBLEMS = ['none', 'not_a_tyre', ...NO_DATE_PROBLEMS] as const;

export const modelAnswerSchema = z.object({
  is_tyre: z.boolean(),
  problem: z.enum(PROBLEMS),
  tin_text: z.string(),
  date_code_found: z.boolean(),
  date_code: z.string(),
  confidence: z.enum(CONFIDENCE_LEVELS),
  box_2d: z.array(z.number()),
});

export type ModelAnswer = z.infer<typeof modelAnswerSchema>;

/** The model fills fields in this order, so the full code is read before the date is picked out. */
export const modelAnswerJsonSchema = {
  type: 'object',
  properties: {
    is_tyre: { type: 'boolean' },
    problem: { type: 'string', enum: PROBLEMS },
    tin_text: {
      type: 'string',
      description: 'The full code as read, without "DOT". Empty if not readable.',
    },
    date_code_found: { type: 'boolean' },
    date_code: { type: 'string', description: 'Digits only. Empty if not found.' },
    confidence: { type: 'string', enum: CONFIDENCE_LEVELS },
    box_2d: {
      type: 'array',
      items: { type: 'integer' },
      description: 'ymin, xmin, ymax, xmax, each 0 to 1000. Empty list if not found.',
    },
  },
  required: [
    'is_tyre',
    'problem',
    'tin_text',
    'date_code_found',
    'date_code',
    'confidence',
    'box_2d',
  ],
};
