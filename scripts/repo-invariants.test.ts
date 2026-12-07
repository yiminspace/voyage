import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LITERAL_COLOR = /#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?|oklch|oklab)\(/i;

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

describe('repository invariants', () => {
  it('never introduces Radix or shadcn dependencies', () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const allDeps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.peerDependencies,
    };
    const forbidden = Object.keys(allDeps).filter(
      (name) => name.startsWith('@radix-ui/') || name.includes('shadcn'),
    );
    expect(forbidden).toEqual([]);
  });

  it('keeps non-token root CSS and non-react entry sources free of literal colors', () => {
    for (const rel of ['index.css', 'src/index.ts', 'src/report.ts']) {
      const stripped = stripComments(readFileSync(path.join(ROOT, rel), 'utf8'));
      expect(stripped.match(LITERAL_COLOR), `${rel} should not hardcode colors`).toBeNull();
    }
  });

  it('has no broken local markdown links in README.md', () => {
    const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    const links = [...readme.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1]);
    for (const target of links) {
      if (target.startsWith('http://') || target.startsWith('https://') || target.startsWith('#')) {
        continue;
      }
      const clean = target.split('#')[0]!.split('?')[0]!;
      if (!clean) continue;
      expect(existsSync(path.join(ROOT, clean)), `broken README link: ${target}`).toBe(true);
    }
  });
});
