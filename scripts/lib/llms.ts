const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
};

/** Turns one of our own built pages into plain text. Not a general HTML parser. */
export const pageText = (html: string): string => {
  const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1];
  if (main === undefined) throw new Error('The page has no <main>');
  return main
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/<a [^>]*href="(https?:[^"]*)"[^>]*>(.*?)<\/a>/g, '$2 ($1)')
    .replace(/<h1[^>]*>/g, '# ')
    .replace(/<h2[^>]*>/g, '\n\n## ')
    .replace(/<li[^>]*>/g, '\n- ')
    .replace(/<\/(h1|h2|p|ol|ul|dt|dd|section)>/g, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[^;\s]+;/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};
