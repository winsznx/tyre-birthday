import { describe, expect, it } from 'vitest';
import { pageText } from '../../scripts/lib/llms';

describe('page as plain text', () => {
  it('keeps headings, lists, outside links and quotes', () => {
    const html = `<header>Menu</header><main class="a"><h1>Title</h1><p>It&#39;s from
      <a href="https://example.com/x">the rule</a>.</p><h2>Part</h2><ul><li>One</li>
      <li>Two</li></ul></main><script>no()</script>`;
    expect(pageText(html)).toBe(
      "# Title\n\nIt's from the rule (https://example.com/x).\n\n## Part\n\n- One\n- Two",
    );
  });

  it('refuses a page with no main part', () => {
    expect(() => pageText('<p>Hi</p>')).toThrow('no <main>');
  });
});
