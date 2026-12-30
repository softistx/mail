import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { concatTheme } from '../theme/generate';
import { THEME_FILE } from './theme';

describe('theme.css and its sources', () => {
	test('theme.css is up to date — run `bun run theme` and commit it', () => {
		expect(readFileSync(THEME_FILE, 'utf8')).toBe(concatTheme());
	});

	test('every source of theme/ is part of it', () => {
		const sources = readdirSync(new URL('../theme', import.meta.url));
		const built = concatTheme();
		for (const file of sources.filter((name) => name.endsWith('.css'))) {
			expect(built).toContain(
				readFileSync(new URL(`../theme/${file}`, import.meta.url), 'utf8'),
			);
		}
	});
});
