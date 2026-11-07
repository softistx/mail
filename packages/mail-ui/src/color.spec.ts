import { describe, expect, test } from 'bun:test';
import { checkBrand } from './brand';
import { brandColorTokens, contrast, textOn } from './color';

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
});
