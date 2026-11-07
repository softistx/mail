import { describe, expect, test } from 'bun:test';
import type { Messages } from './catalogues';
import { templateProperties } from './template';

const messages = (...keys: string[]) =>
	new Map(
		keys.map((key) => [
			key,
			{ text: key, args: new Map(), selects: new Set() },
		]),
	) as unknown as Messages;

function props(own: Messages, reference: Messages) {
	return templateProperties({
		email: 'welcome',
		locale: 'en',
		dir: 'ltr',
		messages: own,
		reference,
		// biome-ignore lint/suspicious/noExplicitAny: the formatter is not reached by `has`.
		format: (() => '') as any,
	});
}

describe('has', () => {
	test('answers whether a key is in the catalogues, and never throws', () => {
		const { has } = props(messages('a.b'), messages('a.b', 'c'));
		expect(has('a.b')).toBe(true);
		expect(has('c')).toBe(false);
		expect(has('missing')).toBe(false);
		expect(has(1 as unknown as string)).toBe(false);
	});

	test('is false for a key the fallback locale lacks too', () => {
		expect(props(messages('x'), messages()).has('x')).toBe(false);
	});
});
