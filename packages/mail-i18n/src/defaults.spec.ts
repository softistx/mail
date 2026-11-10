import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readDefaults, recordDefaults } from './defaults';

let dir = '';
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const entry = { email: 'welcome', locale: 'en' };

describe('recordDefaults', () => {
	test('what a render left is cleared by the next render of the same e-mail', () => {
		dir = mkdtempSync(join(tmpdir(), 'mail-i18n-defaults-'));
		const record = recordDefaults(dir, 'en/welcome');
		record('preheader', 'Hello');
		expect(readDefaults(dir, entry, 'nested')).toEqual([
			['preheader', 'Hello'],
		]);
		// The template dropped its default: the render starts again, giving none.
		recordDefaults(dir, 'en/welcome');
		expect(readDefaults(dir, entry, 'nested')).toEqual([]);
	});

	test('answers nothing without a folder', () => {
		expect(readDefaults(undefined, entry, 'nested')).toEqual([]);
	});
});
