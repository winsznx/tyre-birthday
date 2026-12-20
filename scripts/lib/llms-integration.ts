import { readFile, writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';
import { pageText } from './llms';

/** Writes /llms-full.txt from the README and the built method page, so it can't drift from either. */
export const llmsFullText = (): AstroIntegration => ({
  name: 'llms-full-text',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const readme = await readFile('README.md', 'utf8');
      const method = pageText(await readFile(new URL('method/index.html', dir), 'utf8'));
      await writeFile(new URL('llms-full.txt', dir), `${readme.trim()}\n\n${method}\n`);
    },
  },
});
