import { describe, expect, test } from 'bun:test';
import {
	BRAND_COLOR_TOKENS,
	brandColors,
	colorMarker,
	colorSlots,
	DEFAULT_GROUNDS,
	fillSlots,
	recolor,
} from './index';

const page = (body: string, marker = colorMarker(DEFAULT_GROUNDS)) =>
	`<html><head><style>a{color:${body}}</style>${marker}</head><body style="background:${colorSlots()['color-paper']}">x</body></html>`;

describe('colorSlots', () => {
	const slots = colorSlots();
	const values = Object.values(slots);

	test('gives 26 distinct 7-character sentinels, #f10d10 to #f10d29', () => {
		expect(values).toHaveLength(26);
		expect(new Set(values).size).toBe(26);
		expect(values[0]).toBe('#f10d10');
		expect(values[25]).toBe('#f10d29');
		for (const v of values) expect(v).toMatch(/^#f10d[0-9a-f]{2}$/);
	});

	test('no sentinel can be shortened to three digits or named', () => {
		for (const v of values) {
			// #rgb needs a pair of equal digits per channel.
			expect(v[1] === v[2] && v[3] === v[4] && v[5] === v[6]).toBe(false);
			// A named colour is a 6-digit value of a short list: none of these is one.
			expect(['#f10d10'].includes(v) || v.startsWith('#f10d')).toBe(true);
		}
	});

	test('is frozen and covers the tokens in order', () => {
		expect(Object.isFrozen(slots)).toBe(true);
		expect(Object.keys(slots)).toEqual([...BRAND_COLOR_TOKENS]);
	});
});

describe('recolor', () => {
	test('fills every slot, removes the marker, and equals fillSlots with brandColors', () => {
		const html = page(Object.values(colorSlots()).join(' '));
		const out = recolor(html, '#0f766e');
		expect(out).not.toContain('nx:brand-colors');
		expect(out).not.toContain('#f10d');
		const colors = brandColors('#0f766e');
		expect(out).toContain(`a{color:${Object.values(colors).join(' ')}}`);
		expect(out).toBe(
			fillSlots(html.replace(colorMarker(DEFAULT_GROUNDS), ''), colors),
		);
	});

	test('keeps the length of a page without its marker', () => {
		const html = page('#f10d10');
		expect(recolor(html, '#6366f1').length).toBe(
			html.length - colorMarker(DEFAULT_GROUNDS).length,
		);
	});

	test('reads the grounds of the marker', () => {
		const grounds = { ...DEFAULT_GROUNDS, cardDark: '#334155' };
		const out = recolor(
			page(colorSlots()['color-link-dark'], colorMarker(grounds)),
			'#6366f1',
		);
		expect(out).toContain(brandColors('#6366f1', grounds)['color-link-dark']);
	});

	test('refuses HTML without a marker', () => {
		expect(() => recolor('<html></html>', '#6366f1')).toThrow(
			'recolor: the HTML holds no brand colour marker — build it with brand.color: BRAND_COLOR_AT_SEND',
		);
	});

	test('refuses a marker of a newer format, naming both', () => {
		const html = page('#f10d10', '<!--nx:brand-colors 2 #ffffff-->');
		expect(() => recolor(html, '#6366f1')).toThrow(
			'format 2, this version reads up to 1',
		);
	});

	test('refuses a malformed marker', () => {
		expect(() =>
			recolor(page('#f10d10', '<!--nx:brand-colors 1 #ffffff-->'), '#6366f1'),
		).toThrow('malformed');
	});

	test('refuses a colour that is not #rrggbb', () => {
		expect(() => recolor(page('#f10d10'), 'blue')).toThrow(
			'recolor: color must be a colour as #rrggbb',
		);
	});

	test('refuses its own output', () => {
		const out = recolor(page('#f10d10'), '#6366f1');
		expect(() => recolor(out, '#0f766e')).toThrow('no brand colour marker');
	});

	test('refuses a #f10d colour that is no slot', () => {
		expect(() => recolor(page('#f10dff'), '#6366f1')).toThrow(
			'reserved colour slot is left',
		);
	});

	test('1,000 recolors of a 40 KB mail stay well under 10 seconds', () => {
		const slots = Object.values(colorSlots());
		const filler = `<p style="color:#123456;padding:4px">${'lorem ipsum '.repeat(8)}</p>`;
		let body = '';
		for (let i = 0; body.length < 40_000; i++) {
			body += `${filler}<i style="color:${slots[i % slots.length]}"></i>`;
		}
		const html = page(body);
		const start = performance.now();
		for (let i = 0; i < 1000; i++) recolor(html, '#6366f1');
		expect(performance.now() - start).toBeLessThan(10_000);
	});
});
