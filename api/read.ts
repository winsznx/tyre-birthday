import { isOverLimit } from '../server/rate-limit.js';
import { createReadHandler } from '../server/read-handler.js';
import { readSidewall } from '../server/reader.js';
import { READER, readsEnabled } from '../server/settings.js';

const handle = createReadHandler({
  readsEnabled,
  isOverLimit,
  read: (jpeg, today) =>
    readSidewall(jpeg, today, { ...READER, apiKey: process.env.GEMINI_API_KEY ?? '' }),
  log: (line) => console.log(line),
});

export default { fetch: handle };
