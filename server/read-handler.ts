import { civilDateOf, type CivilDate } from '../shared/decoder/index.js';
import type { ReadAnswer } from '../shared/types/reader.js';
import { ReaderError, type Reading } from './reader.js';
import { MAX_PHOTO_BYTES, RATE_LIMIT_WINDOW_SECONDS, READER } from './settings.js';

export interface ReadDependencies {
  readsEnabled: () => boolean;
  isOverLimit: (request: Request) => Promise<boolean>;
  read: (jpeg: Uint8Array, today: CivilDate) => Promise<Reading>;
  log: (line: string) => void;
}

const FAILURES = {
  busy: [429, { outcome: 'busy', scope: 'service' }],
  timeout: [504, { outcome: 'error', reason: 'timeout' }],
  model: [502, { outcome: 'error', reason: 'model' }],
} as const satisfies Record<ReaderError['kind'], readonly [number, ReadAnswer]>;

const NOT_CACHED = { 'Cache-Control': 'no-store' };

const answer = (status: number, body: ReadAnswer, headers: HeadersInit = {}): Response =>
  Response.json(body, { status, headers: { ...NOT_CACHED, ...headers } });

const isFromThisHost = (request: Request): boolean => {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
};

const isJpeg = (request: Request): boolean =>
  request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() === 'image/jpeg';

const readAnswer = ({ result, ms }: Reading): ReadAnswer =>
  result.outcome === 'read'
    ? { ...result, model: READER.model, promptVersion: READER.promptVersion, ms }
    : result;

export const createReadHandler =
  ({ readsEnabled, isOverLimit, read, log }: ReadDependencies) =>
  async (request: Request): Promise<Response> => {
    if (request.method !== 'POST') {
      return new Response(null, { status: 405, headers: { ...NOT_CACHED, Allow: 'POST' } });
    }
    if (!isFromThisHost(request)) return answer(403, { outcome: 'error', reason: 'origin' });
    if (!readsEnabled()) return answer(503, { outcome: 'busy', scope: 'service' });
    if (await isOverLimit(request)) {
      return answer(
        429,
        { outcome: 'busy', scope: 'you' },
        { 'Retry-After': String(RATE_LIMIT_WINDOW_SECONDS) },
      );
    }
    if (!isJpeg(request)) return answer(415, { outcome: 'error', reason: 'type' });
    if (Number(request.headers.get('content-length')) > MAX_PHOTO_BYTES) {
      return answer(413, { outcome: 'error', reason: 'too_large' });
    }
    const jpeg = new Uint8Array(await request.arrayBuffer());
    if (jpeg.byteLength === 0) return answer(400, { outcome: 'error', reason: 'empty' });
    if (jpeg.byteLength > MAX_PHOTO_BYTES) {
      return answer(413, { outcome: 'error', reason: 'too_large' });
    }

    const startedAt = Date.now();
    const report = (outcome: string, confidence: string | null) =>
      log(
        JSON.stringify({
          at: new Date(startedAt).toISOString(),
          outcome,
          confidence,
          ms: Date.now() - startedAt,
          model: READER.model,
          promptVersion: READER.promptVersion,
        }),
      );

    try {
      const reading = await read(jpeg, civilDateOf(new Date()));
      const { result } = reading;
      report(result.outcome, result.outcome === 'read' ? result.confidence : null);
      return answer(200, readAnswer(reading));
    } catch (error) {
      const kind = error instanceof ReaderError ? error.kind : 'model';
      report(kind, null);
      const [status, body] = FAILURES[kind];
      return answer(status, body);
    }
  };
