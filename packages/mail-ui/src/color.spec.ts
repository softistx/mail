import { describe, expect, test } from 'bun:test';
import { BRAND_COLOR_TOKENS, colorSlots } from '@softistx/mail/brand-color';
import { BRAND_COLOR_AT_SEND, checkBrand } from './brand';
import { brandColorTokens, contrast } from './color';
import { themeWithBrand, ui } from './plugin';

describe('brandColorTokens', () => {
	test.each(['#6366f1', '#0f766e', '#facc15', '#18181b', '#ffffff'])(
		'%s: a button text, a light link and a dark link, each at AA',
		(color) => {
			const t = brandColorTokens(color);
			const ground = t['color-primary'] as string;
			if (color === '#0f766e') expect(ground).toBe(color);
			expect(
				contrast(t['color-primary-foreground'] as string, ground),
			).toBeGreaterThanOrEqual(4.5);
			expect(
				contrast(t['color-link'] as string, '#ffffff'),
			).toBeGreaterThanOrEqual(4.5);
			expect(
				contrast(t['color-link-dark'] as string, '#0f172b'),
			).toBeGreaterThanOrEqual(4.5);
		},
	);

	test('refuses a colour that is not #rrggbb', () => {
		expect(() => checkBrand({ name: 'A', color: 'violet' })).toThrow(
			'ui: brand.color must be a colour as #rrggbb',
		);
		expect(() => checkBrand({ name: 'A', color: '#6366f1' })).not.toThrow();
	});

	test.each(['#fff', 'violet', 6366, '#6366f1ff'])(
		'refuses brand.color %p',
		(color) => {
			expect(() => checkBrand({ name: 'A', color })).toThrow(
				'ui: brand.color must be a colour as #rrggbb',
			);
		},
	);

	test('accepts an uppercase hex and writes it lowercase', () => {
		expect(() => checkBrand({ name: 'A', color: '#6366F1' })).not.toThrow();
		expect(brandColorTokens('#6366F1')).toEqual(brandColorTokens('#6366f1'));
	});

	test('tints the hover from the link colour, not the info blue', () => {
		const t = brandColorTokens('#6366f1');
		expect(t['color-link-10']).toMatch(/^#[0-9a-f]{6}$/);
		expect(t['color-link-10']).not.toBe('#e5eff8');
		expect(t['color-link-10-dark']).toMatch(/^#[0-9a-f]{6}$/);
	});

	test('reaches AA on a project dark card passed in', () => {
		const t = brandColorTokens('#6366f1', { cardDark: '#334155' });
		expect(
			contrast(t['color-link-dark'] as string, '#334155'),
		).toBeGreaterThanOrEqual(4.5);
	});
});

describe('themeWithBrand', () => {
	test('a theme token overrides the token the brand colour sets', () => {
		const tokens = themeWithBrand(
			{ name: 'A', color: '#6366f1' },
			{ 'color-primary': '#0f766e', 'color-card-dark': '#334155' },
		);
		expect(tokens['color-primary']).toBe('#0f766e');
		// Not overridden: still the brand's, reached against the project's card.
		expect(tokens['color-primary-foreground']).toBe('#ffffff');
		expect(
			contrast(tokens['color-link-dark'] as string, '#334155'),
		).toBeGreaterThanOrEqual(4.5);
	});

	test('sets nothing without a brand colour', () => {
		expect(themeWithBrand({ name: 'A' }, undefined)).toEqual({});
	});
});

describe('brand.color at send time', () => {
	const atSend = { name: 'A', color: BRAND_COLOR_AT_SEND };

	test('is a constant, and the only word besides #rrggbb', () => {
		expect(BRAND_COLOR_AT_SEND).toBe('at-send');
		expect(() => checkBrand(atSend)).not.toThrow();
		expect(() => checkBrand({ name: 'A', color: 'later' })).toThrow(
			'ui: brand.color must be a colour as #rrggbb, or BRAND_COLOR_AT_SEND',
		);
	});

	test('sets the 26 slots, and a theme token still wins its own', () => {
		const tokens = themeWithBrand(atSend, {
			'color-card-dark': '#334155',
			'color-link': '#112233',
		});
		for (const token of BRAND_COLOR_TOKENS) {
			expect(tokens[token]).toBe(
				token === 'color-link' ? '#112233' : colorSlots()[token],
			);
		}
		expect(tokens['color-card-dark']).toBe('#334155');
	});

	test('refuses theme.color-primary: the colour sets it', () => {
		expect(() =>
			ui({ brand: atSend, theme: { 'color-primary': '#0f766e' } }),
		).toThrow(
			'ui: theme.color-primary cannot be set with brand.color at send time — the colour sets it',
		);
	});

	test.each([
		'color-background',
		'color-card',
		'color-background-dark',
		'color-card-dark',
	])('refuses a %s that is not #rrggbb', (token) => {
		expect(() =>
			ui({ brand: atSend, theme: { [token]: 'oklch(0.2 0.04 265)' } }),
		).toThrow(
			`ui: theme.${token} must be #rrggbb with brand.color at send time`,
		);
	});

	test('refuses grounds that leave no AA at build time, not at the first send', () => {
		expect(() =>
			ui({
				brand: atSend,
				theme: { 'color-card': '#555555', 'color-background': '#555555' },
			}),
		).toThrow('ui: theme grounds leave no colour that reads at AA');
	});

	test('reserves the #f10d family against a theme value', () => {
		expect(() =>
			ui({ brand: atSend, theme: { 'color-warning': '#F10D55' } }),
		).toThrow('uses a #f10d.. colour');
		expect(() =>
			ui({ brand: { name: 'A' }, theme: { 'color-warning': '#f10d55' } }),
		).not.toThrow();
	});
});

describe('a literal brand.color through the slots', () => {
	test('still builds on grounds that cannot reach AA: a minor adds no refusal', () => {
		const grounds = { 'color-card': '#555555', 'color-background': '#555555' };
		expect(() =>
			themeWithBrand({ name: 'A', color: '#6366f1' }, grounds),
		).not.toThrow();
		expect(() =>
			ui({ brand: { name: 'A', color: '#6366f1' }, theme: grounds }),
		).not.toThrow();
		// A slot override keeps the six tokens of the legacy path, best effort too.
		expect(() =>
			ui({
				brand: { name: 'A', color: '#6366f1' },
				theme: { ...grounds, 'color-primary-5': '#eeeeff' },
			}),
		).not.toThrow();
	});

	test('sets the slots, not the colour, when nothing overrides a slot', () => {
		const tokens = themeWithBrand(
			{ name: 'A', color: '#6366f1' },
			{ 'color-card-dark': '#334155', 'color-warning': '#ff8800' },
		);
		expect(tokens['color-primary']).toBe(colorSlots()['color-primary']);
		expect(tokens['color-warning']).toBe('#ff8800');
	});

	test('keeps the six tokens of 1.4.0 when the theme overrides a slot or sets an oklch ground', () => {
		for (const theme of [
			{ 'color-primary-5': '#eeeeff' },
			{ 'color-card': 'oklch(0.99 0 0)' },
		]) {
			const tokens = themeWithBrand({ name: 'A', color: '#6366f1' }, theme);
			expect(Object.keys(tokens)).toContain('color-link-dark');
			expect(tokens['color-primary']).toMatch(/^#[0-9a-f]{6}$/);
			expect(tokens['color-primary']).not.toBe(colorSlots()['color-primary']);
		}
	});
});
