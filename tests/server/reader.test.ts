import { describe, expect, it } from 'vitest';
import { readSidewall, type ReaderSettings } from '../../server/reader';

const TODAY = { year: 2026, month: 12, day: 20 };
const JPEG = new Uint8Array([0xff, 0xd8, 0xff]);
const ANSWER = {
  is_tyre: true,
  problem: 'none',
  tin_text: '4B9X JHRR 2319',
  date_code_found: true,
  date_code: '2319',
  confidence: 'high',
  box_2d: [410, 620, 480, 760],
};

const interactionWith = (text: string) =>
  Response.json({
    id: 'i1',
    status: 'completed',
    steps: [{ type: 'model_output', content: [{ type: 'text', text }] }],
    usage: { total_input_tokens: 1400, total_output_tokens: 90, total_thought_tokens: 60 },
  });

const settingsWith = (respond: (request: Request) => Response | Promise<Response>) => {
  const requests: Request[] = [];
  const settings: ReaderSettings = {
    apiKey: 'test',
    model: 'gemini-3.8-flash',
    promptVersion: 'p1',
    thinkingLevel: 'low',
    timeLimitMs: 200,
    fetch: async (input, init) => {
      const request = new Request(input, init);
      requests.push(request.clone());
      return respond(request);
    },
  };
  return { settings, requests };
};

describe('reader call', () => {
  it('sends one unstored request with the photo after the text', async () => {
    const { settings, requests } = settingsWith(() => interactionWith(JSON.stringify(ANSWER)));
    await readSidewall(JPEG, TODAY, settings);

    expect(requests).toHaveLength(1);
    const body: unknown = await requests[0]?.json();
    expect(body).toMatchObject({
      model: 'gemini-3.8-flash',
      store: false,
      generation_config: { thinking_level: 'low' },
      input: [
        { type: 'text', text: 'Read the date code on this tyre.' },
        { type: 'image', data: '/9j/', mime_type: 'image/jpeg', resolution: 'high' },
      ],
      response_format: { type: 'text', mime_type: 'application/json' },
    });
  });

  it('returns the checked reading and the token counts', async () => {
    const { settings } = settingsWith(() => interactionWith(JSON.stringify(ANSWER)));
    await expect(readSidewall(JPEG, TODAY, settings)).resolves.toMatchObject({
      result: { outcome: 'read', dateCode: '2319', confidence: 'high' },
      tokens: { input: 1400, output: 90, thought: 60 },
    });
  });

  it.each([
    ['busy', 429],
    ['busy', 503],
    ['model', 500],
    ['model', 400],
  ])('reports %s on status %i without trying again', async (kind, status) => {
    const { settings, requests } = settingsWith(() =>
      Response.json({ error: { message: 'refused' } }, { status }),
    );
    await expect(readSidewall(JPEG, TODAY, settings)).rejects.toMatchObject({ kind });
    expect(requests).toHaveLength(1);
  });

  it.each([['not json'], ['{"is_tyre":true}']])('rejects the answer %s', async (text) => {
    const { settings } = settingsWith(() => interactionWith(text));
    await expect(readSidewall(JPEG, TODAY, settings)).rejects.toMatchObject({ kind: 'model' });
  });

  it('gives up at the time limit and cancels the request', async () => {
    const { settings, requests } = settingsWith(
      (request) =>
        new Promise((_resolve, reject) => {
          request.signal.addEventListener('abort', () => reject(request.signal.reason));
        }),
    );
    await expect(readSidewall(JPEG, TODAY, settings)).rejects.toMatchObject({ kind: 'timeout' });
    expect(requests[0]?.signal.aborted).toBe(true);
  });

  it('gives up at the time limit even when the network ignores the abort', async () => {
    const { settings } = settingsWith(() => new Promise(() => undefined));
    await expect(readSidewall(JPEG, TODAY, settings)).rejects.toMatchObject({ kind: 'timeout' });
  });
});
