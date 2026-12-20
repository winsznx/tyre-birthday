import { READER, readsEnabled } from '../server/settings.js';

export default {
  fetch: (): Response =>
    Response.json(
      {
        ok: true,
        model: READER.model,
        promptVersion: READER.promptVersion,
        readsEnabled: readsEnabled(),
        build: process.env.BUILD_COMMIT ?? 'local',
      },
      { headers: { 'Cache-Control': 'no-store' } },
    ),
};
