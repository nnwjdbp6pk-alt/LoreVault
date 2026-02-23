import crypto from 'node:crypto';
import MarkdownIt from 'markdown-it';

const md = new MarkdownIt();

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeDate(input: unknown): string {
  if (!input) return '';
  if (typeof input === 'string') {
    const iso = input.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    if (!iso) return input;
    const year = iso[1];
    const month = iso[2] ?? '01';
    const day = iso[3] ?? '01';
    return `${year}-${month}-${day}`;
  }

  if (typeof input === 'object') {
    const date = input as Record<string, unknown>;
    const era = typeof date.era === 'string' ? date.era : 'AD';
    const year = String(date.year ?? '').padStart(4, '0');
    const month = String(date.month ?? 1).padStart(2, '0');
    const day = String(date.day ?? 1).padStart(2, '0');
    return `${era}:${year}-${month}-${day}`;
  }

  return String(input);
}

export function computeHash(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export interface WikiLink {
  slug: string;
  label?: string;
}

export function extractWikiLinks(content: string): WikiLink[] {
  const tokens = md.parse(content, {});
  const links: WikiLink[] = [];

  const parseText = (text: string) => {
    const regex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      links.push({ slug: match[1].trim(), label: match[2]?.trim() });
    }
  };

  for (const token of tokens) {
    if (token.type === 'fence' || token.type === 'code_block') {
      continue;
    }

    if (token.type === 'inline' && token.children) {
      for (const child of token.children) {
        if (child.type === 'code_inline') {
          continue;
        }
        if (child.type === 'text') {
          parseText(child.content);
        }
      }
    }
  }

  return links;
}
