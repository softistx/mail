import { describe, expect, test } from 'bun:test';
import {
	BRAND_COLOR_TOKENS,
	type BrandGrounds,
	brandColors,
	contrast,
	DEFAULT_GROUNDS,
	isBrandColor,
} from './index';

describe('isBrandColor', () => {
	test.each(['#6366f1', '#6366F1', '#000000'])('accepts %s', (v) => {
		expect(isBrandColor(v)).toBe(true);
	});
	test.each(['#fff', 'violet', 6366, '#6366f1ff', '6366f1', null, undefined])(
		'refuses %p',
		(v) => {
			expect(isBrandColor(v)).toBe(false);
		},
	);
});

const CUSTOM: readonly Partial<BrandGrounds>[] = [
	{},
	{ background: '#f8fafc', card: '#f1f5f9', cardDark: '#334155' },
	{ backgroundDark: '#000000', cardDark: '#111111', card: '#fafafa' },
];

const STEPS = Array.from({ length: 17 }, (_, i) => Math.min(255, i * 16));

describe('brandColors: AA over a 17x17x17 grid of colours', () => {
	for (const grounds of CUSTOM) {
		test(`grounds ${JSON.stringify(grounds)}`, () => {
			const g = { ...DEFAULT_GROUNDS, ...grounds };
			const bad: string[] = [];
			for (const r of STEPS) {
				for (const gr of STEPS) {
					for (const b of STEPS) {
						const color = `#${[r, gr, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
						const t = brandColors(color, grounds);
						const check = (name: string, ratio: number, min: number) => {
							if (ratio < min) bad.push(`${color} ${name} ${ratio.toFixed(2)}`);
						};
						check(
							'foreground on primary',
							contrast(t['color-primary-foreground'], t['color-primary']),
							4.5,
						);
						check('link on card', contrast(t['color-link'], g.card), 4.5);
						check(
							'link on paper',
							contrast(t['color-link'], t['color-paper']),
							4.5,
						);
						check(
							'dark link on card-dark',
							contrast(t['color-link-dark'], g.cardDark),
							4.5,
						);
						check(
							'dark link on paper-dark',
							contrast(t['color-link-dark'], t['color-paper-dark']),
							4.5,
						);
						check(
							'primary-dark on card-dark',
							contrast(t['color-primary-dark'], g.cardDark),
							3,
						);
						check(
							'foreground on hover',
							contrast(t['color-primary-foreground'], t['color-primary-hover']),
							4.5,
						);
						for (const [name, ground] of [
							['card', g.card],
							['paper', t['color-paper']],
							['15 tint', t['color-primary-15']],
						] as const) {
							check(
								`primary-text on ${name}`,
								contrast(t['color-primary-text'], ground),
								4.5,
							);
						}
						for (const [name, ground] of [
							['card-dark', g.cardDark],
							['paper-dark', t['color-paper-dark']],
							['15 tint dark', t['color-primary-15-dark']],
						] as const) {
							check(
								`primary-text-dark on ${name}`,
								contrast(t['color-primary-text-dark'], ground),
								4.5,
							);
						}
						check(
							'foreground-dark on primary-dark',
							contrast(
								t['color-primary-foreground-dark'],
								t['color-primary-dark'],
							),
							4.5,
						);
					}
				}
			}
			expect(bad).toEqual([]);
		});
	}
});

describe('brandColors', () => {
	test('gives every token as lowercase #rrggbb, in the order of BRAND_COLOR_TOKENS', () => {
		const t = brandColors('#6366F1');
		expect(Object.keys(t)).toEqual([...BRAND_COLOR_TOKENS]);
		for (const v of Object.values(t)) expect(v).toMatch(/^#[0-9a-f]{6}$/);
		expect(BRAND_COLOR_TOKENS).toHaveLength(26);
	});

	test('ignores the case of its colour, and is deterministic', () => {
		expect(brandColors('#6366F1')).toEqual(brandColors('#6366f1'));
		expect(brandColors('#6366f1')).toEqual(brandColors('#6366f1'));
	});

	test('keeps a brand colour that reads, darkens one that does not', () => {
		expect(brandColors('#0f766e')['color-primary']).toBe('#0f766e');
		expect(brandColors('#6366f1')['color-primary']).not.toBe('#6366f1');
	});

	test('mixes the tints in sRGB over the grounds', () => {
		const t = brandColors('#0f766e');
		expect(t['color-primary-15']).toBe('#dbeae9');
		expect(t['color-primary-5']).toBe(t['color-paper']);
	});

	test('lifts the dark ground of a dark brand colour to 3:1 on the dark card', () => {
		const t = brandColors('#18181b');
		expect(t['color-primary']).toBe('#18181b');
		expect(contrast(t['color-primary-dark'], '#0f172b')).toBeGreaterThanOrEqual(
			3,
		);
		expect(t['color-primary-dark']).not.toBe('#18181b');
	});

	test('lifts the dark link to 7:1 on the dark card when the grounds allow it', () => {
		for (const color of ['#6366f1', '#0f766e', '#18181b', '#facc15']) {
			const t = brandColors(color);
			expect(contrast(t['color-link-dark'], '#0f172b')).toBeGreaterThanOrEqual(
				7,
			);
			expect(
				contrast(t['color-primary-text-dark'], '#0f172b'),
			).toBeGreaterThanOrEqual(7);
		}
	});

	test('lifts the dark link of a neutral brand to 11:1, lighter than the muted captions', () => {
		for (const color of ['#18181b', '#808080']) {
			const t = brandColors(color);
			expect(contrast(t['color-link-dark'], '#0f172b')).toBeGreaterThanOrEqual(
				11,
			);
		}
	});

	test('keeps its best effort on grounds without AA when strict is off', () => {
		const grounds = { card: '#555555', background: '#555555' };
		expect(() => brandColors('#6366f1', grounds)).toThrow();
		expect(
			Object.keys(brandColors('#6366f1', grounds, { strict: false })),
		).toHaveLength(26);
	});

	test('refuses a colour that is not #rrggbb', () => {
		expect(() => brandColors('violet')).toThrow(
			'brandColors: color must be a colour as #rrggbb',
		);
	});

	test('refuses a ground that is not #rrggbb', () => {
		expect(() => brandColors('#6366f1', { cardDark: 'navy' })).toThrow(
			'brandColors: grounds.cardDark must be a colour as #rrggbb',
		);
	});

	test('refuses grounds on which AA cannot be reached', () => {
		expect(() =>
			brandColors('#6366f1', { card: '#555555', background: '#555555' }),
		).toThrow('brandColors: the grounds leave no colour that reads at AA');
	});
});
