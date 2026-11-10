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

function props(
	own: Messages,
	reference: Messages,
	onDefault?: (name: string, fallback: string) => void,
) {
	return templateProperties({
		...(onDefault === undefined ? {} : { onDefault }),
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

describe('placeholder', () => {
	test('writes the mark, and with a fallback reports it as the default of the variable', () => {
		const seen: [string, string][] = [];
		const { placeholder } = props(messages(), messages(), (name, fallback) =>
			seen.push([name, fallback]),
		);
		expect(placeholder('name')).toBe('{{ name }}');
		expect(seen).toEqual([]);
		expect(placeholder('preheader', 'One click.')).toBe('{{ preheader }}');
		expect(seen).toEqual([['preheader', 'One click.']]);
	});

	test('refuses a fallback that is not text, and a second, different fallback for one name', () => {
		const { placeholder } = props(messages(), messages(), () => {});
		expect(() => placeholder('preheader', 1 as unknown as string)).toThrow(
			"i18n: en: welcome calls placeholder('preheader', …) with a fallback that is not text — as placeholder('preheader', t('welcome.preheader'))",
		);
		placeholder('preheader', 'A');
		expect(() => placeholder('preheader', 'B')).toThrow(
			"i18n: en: welcome gives placeholder('preheader', …) two different fallbacks — a variable has one default",
		);
	});
});
