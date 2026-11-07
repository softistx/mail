import { describe, expect, test } from 'bun:test';
import { checkBrand } from './brand';
import { brandColorTokens, contrast, textOn } from './color';
import { themeWithBrand } from './plugin';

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

	test('picks white on a dark ground and near-black on a light one', () => {
		expect(textOn('#4338ca')).toBe('#ffffff');
		expect(textOn('#facc15')).toBe('#18181b');
	});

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
		const t = brandColorTokens('#6366f1', '#334155');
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
