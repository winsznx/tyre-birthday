import { isOverLimit } from '../server/rate-limit';
import { createReadHandler } from '../server/read-handler';
import { readSidewall } from '../server/reader';
import { READER, readsEnabled } from '../server/settings';

const handle = createReadHandler({
  readsEnabled,
  isOverLimit,
  read: (jpeg, today) =>
    readSidewall(jpeg, today, { ...READER, apiKey: process.env.GEMINI_API_KEY ?? '' }),
  log: (line) => console.log(line),
});

export default { fetch: handle };
