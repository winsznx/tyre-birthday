import { describe, expect, it, vi } from 'vitest';
import { createReadHandler, type ReadDependencies } from '../../server/read-handler';
import { ReaderError, type Reading } from '../../server/reader';
import { MAX_PHOTO_BYTES } from '../../server/settings';
import type { CheckedReading } from '../../shared/types/reader';

const READ: CheckedReading = {
  outcome: 'read',
  dateCode: '2319',
  confidence: 'high',
  box: { ymin: 1, xmin: 2, ymax: 3, xmax: 4 },
  tin: null,
};

const reading = (result: CheckedReading): Reading => ({
  result,
  ms: 1500,
  tokens: { input: 1480, output: 70, thought: 0 },
});

const handlerWith = (changes: Partial<ReadDependencies> = {}) => {
  const read = vi.fn<ReadDependencies['read']>(async () => reading(READ));
  const log = vi.fn<ReadDependencies['log']>();
  const isOverLimit = vi.fn<ReadDependencies['isOverLimit']>(async () => false);
  const handle = createReadHandler({
    readsEnabled: () => true,
    isOverLimit,
    read,
    log,
    ...changes,
  });
  return { handle, read, log, isOverLimit };
};

const HEADERS = {
  host: 'tyre-birthday.vercel.app',
  origin: 'https://tyre-birthday.vercel.app',
  'content-type': 'image/jpeg',
};

const post = (body: BodyInit = new Uint8Array([0xff, 0xd8]), headers: HeadersInit = {}) =>
  new Request('https://tyre-birthday.vercel.app/api/read', {
    method: 'POST',
    headers: { ...HEADERS, ...headers },
    body,
  });

describe('requests refused before the model is called', () => {
  it.each<[string, Request, Partial<ReadDependencies>, number, object | null]>([
    [
      'wrong method',
      new Request('https://tyre-birthday.vercel.app/api/read', { headers: HEADERS }),
      {},
      405,
      null,
    ],
    [
      'another origin',
      post(undefined, { origin: 'https://example.com' }),
      {},
      403,
      { outcome: 'error', reason: 'origin' },
    ],
    [
      'an origin that is not an address',
      post(undefined, { origin: 'null' }),
      {},
      403,
      { outcome: 'error', reason: 'origin' },
    ],
    [
      'reads switched off',
      post(),
      { readsEnabled: () => false },
      503,
      { outcome: 'busy', scope: 'service' },
    ],
    [
      'rate limit hit',
      post(),
      { isOverLimit: async () => true },
      429,
      { outcome: 'busy', scope: 'you' },
    ],
    [
      'wrong content type',
      post(undefined, { 'content-type': 'image/png' }),
      {},
      415,
      { outcome: 'error', reason: 'type' },
    ],
    [
      'a body over the limit',
      post(new Uint8Array(MAX_PHOTO_BYTES + 1)),
      {},
      413,
      { outcome: 'error', reason: 'too_large' },
    ],
    ['an empty body', post(new Uint8Array()), {}, 400, { outcome: 'error', reason: 'empty' }],
  ])('%s', async (_name, request, changes, status, body) => {
    const { handle, read } = handlerWith(changes);
    const response = await handle(request);
    expect(response.status).toBe(status);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(body === null ? await response.text() : await response.json()).toEqual(body ?? '');
    expect(read).not.toHaveBeenCalled();
  });

  it('refuses a declared size over the limit without reading the body', async () => {
    const request = post(undefined, { 'content-length': String(MAX_PHOTO_BYTES + 1) });
    const { handle } = handlerWith();
    expect((await handle(request)).status).toBe(413);
    expect(request.bodyUsed).toBe(false);
  });

  it('tells a limited caller when to come back', async () => {
    const { handle } = handlerWith({ isOverLimit: async () => true });
    expect((await handle(post())).headers.get('retry-after')).toBe('60');
  });

  it('does not count a request from another origin against the limit', async () => {
    const { handle, isOverLimit } = handlerWith();
    await handle(post(undefined, { origin: 'https://example.com' }));
    expect(isOverLimit).not.toHaveBeenCalled();
  });
});

describe('answers', () => {
  it('returns a read with its model and prompt version', async () => {
    const response = await handlerWith().handle(post());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ...READ,
      model: expect.any(String),
      promptVersion: expect.any(String),
      ms: 1500,
    });
  });

  it.each<CheckedReading>([
    { outcome: 'no_date_code', problem: 'partial_code_only' },
    { outcome: 'not_a_tyre' },
  ])('returns $outcome', async (result) => {
    const response = await handlerWith({ read: async () => reading(result) }).handle(post());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(result);
  });

  it.each([
    ['busy', 429, { outcome: 'busy', scope: 'service' }],
    ['timeout', 504, { outcome: 'error', reason: 'timeout' }],
    ['model', 502, { outcome: 'error', reason: 'model' }],
  ] as const)('maps a %s failure to %i', async (kind, status, body) => {
    const { handle } = handlerWith({ read: () => Promise.reject(new ReaderError(kind)) });
    const response = await handle(post());
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
  });

  it('logs the outcome and never the caller', async () => {
    const { handle, log } = handlerWith();
    await handle(post(undefined, { 'x-forwarded-for': '203.0.113.9' }));
    expect(log).toHaveBeenCalledOnce();
    const line = log.mock.calls[0]?.[0] ?? '';
    expect(JSON.parse(line)).toMatchObject({ outcome: 'read', confidence: 'high' });
    expect(line).not.toContain('203.0.113.9');
  });
});
