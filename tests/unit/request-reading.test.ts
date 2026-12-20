import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestReading } from '../../src/lib/request-reading';

const photo = new Blob(['photo'], { type: 'image/jpeg' });
const neverCancelled = new AbortController().signal;

const stub = (online: boolean, fetcher: typeof fetch) => {
  vi.stubGlobal('navigator', { onLine: online });
  vi.stubGlobal('fetch', vi.fn(fetcher));
};

afterEach(() => vi.unstubAllGlobals());

describe('asking the reader', () => {
  it('sends the JPEG and where it came from', async () => {
    stub(true, () => Promise.resolve(Response.json({ outcome: 'not_a_tyre' })));
    expect(await requestReading(photo, 'camera', neverCancelled)).toEqual({
      outcome: 'not_a_tyre',
    });
    expect(fetch).toHaveBeenCalledWith(
      '/api/read',
      expect.objectContaining({
        method: 'POST',
        body: photo,
        headers: { 'Content-Type': 'image/jpeg', 'X-TB-Source': 'camera' },
      }),
    );
  });

  it('passes on a refusal that carries an answer', async () => {
    stub(true, () =>
      Promise.resolve(Response.json({ outcome: 'busy', scope: 'you' }, { status: 429 })),
    );
    expect(await requestReading(photo, 'upload', neverCancelled)).toEqual({
      outcome: 'busy',
      scope: 'you',
    });
  });

  it.each([
    ['a page from the platform', () => Promise.resolve(new Response('FUNCTION_PAYLOAD_TOO_LARGE'))],
    ['JSON in another shape', () => Promise.resolve(Response.json({ error: 'nope' }))],
    ['a dropped connection', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('treats %s as no answer', async (_what, fetcher) => {
    stub(true, fetcher);
    expect(await requestReading(photo, 'upload', neverCancelled)).toEqual({
      outcome: 'no_answer',
    });
  });

  it('says there is no connection without trying one', async () => {
    stub(false, () => Promise.reject(new TypeError('Failed to fetch')));
    expect(await requestReading(photo, 'upload', neverCancelled)).toEqual({ outcome: 'offline' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('answers null when the person cancelled', async () => {
    stub(true, (_url, init) => {
      init?.signal?.throwIfAborted();
      return Promise.reject(new TypeError('Not cancelled'));
    });
    expect(await requestReading(photo, 'upload', AbortSignal.abort())).toBeNull();
  });
});
