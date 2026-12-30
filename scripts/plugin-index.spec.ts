import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildIndex, INDEX_PATH, packageFolders } from './plugin-index';

const ROOT = join(import.meta.dir, '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

describe('the mail plugin', () => {
	test('has a name and no version', () => {
		const manifest = JSON.parse(
			read('plugins/mail/.claude-plugin/plugin.json'),
		);
		expect(manifest.name).toBe('mail');
		expect(manifest).not.toHaveProperty('version');
	});

	test('commits the index the packages give now (`bun run plugins:index`)', () => {
		expect(read(INDEX_PATH)).toBe(buildIndex(ROOT));
	});

	test('names every package in the skill', () => {
		const skill = read('plugins/mail/skills/use-mail/SKILL.md');
		for (const folder of packageFolders(ROOT)) {
			expect(skill).toContain(`\`@softistx/${folder}\``);
		}
	});
});
