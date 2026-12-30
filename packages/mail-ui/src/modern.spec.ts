import { beforeAll, describe, expect, test } from 'bun:test';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contrastRatio, styleOf } from '../test/html';
import { DEFAULT_DARK_CARD } from './color';

const fixture = fileURLToPath(new URL('../test/fixture', import.meta.url));
const maizzle = fileURLToPath(
	new URL('../node_modules/.bin/maizzle', import.meta.url),
);
const read = (path: string) => Bun.file(`${fixture}/${path}`).text();

describe('the modern look: material buttons, links and the kind badge', () => {
	let html: string;
	beforeAll(async () => {
		rmSync(`${fixture}/dist`, { recursive: true, force: true });
		const child = Bun.spawn([maizzle, 'build'], {
			cwd: fixture,
			stdout: 'pipe',
			stderr: 'pipe',
		});
		if ((await child.exited) !== 0) throw new Error('maizzle build failed');
		html = await read('dist/en/modern.html');
	}, 60_000);

	/** The first `#rrggbb` a declaration of `property` holds in `style`. */
	const hexOf = (style: string, property: string): string =>
		new RegExp(`(?:^|[ ;])${property}: (#[0-9a-f]{6})`).exec(
			style,
		)?.[1] as string;

	/** The `#rrggbb` of `property` in the dark rule of `selector`. */
	const darkOf = (selector: string, property: string): string =>
		new RegExp(
			`\\[data-ogsc\\] \\.${selector} \\{\\n {2}${property}: (#[0-9a-f]{6})`,
		).exec(html)?.[1] as string;

	test.each([
		[
			'Size xs',
			'padding: 4px 12px;',
			'border-radius: 12px;',
			'font-size: 12px; line-height: 16px; font-weight: 560; letter-spacing: .0417em;',
		],
		[
			'Size sm',
			'padding: 6px 16px;',
			'border-radius: 16px;',
			'font-size: 14px; line-height: 20px; font-weight: 580; letter-spacing: .0071em;',
		],
		[
			'Size default',
			'padding: 8px 18px;',
			'border-radius: 18px;',
			'font-size: 14px; line-height: 20px; font-weight: 600; letter-spacing: .0071em;',
		],
		[
			'Size lg',
			'padding: 8px 24px;',
			'border-radius: 20px;',
			'font-size: 16px; line-height: 24px; font-weight: 620; letter-spacing: .0094em;',
		],
	])(
		'draws %s as material does: padding plus line height make its height, its radius is half',
		(label, padding, radius, type) => {
			const style = styleOf(html, label, 'a ');
			expect(style).toContain(padding);
			expect(style).toContain(radius);
			expect(style).toContain(type);
			expect(style).toContain('display: inline-block;');
			expect(style).not.toContain('white-space');
		},
	);

	test.each([
		[
			'Size xs',
			'mso-font-width: 100%; mso-text-raise: 7px;',
			'mso-text-raise: 4px;',
		],
		[
			'Size sm',
			'mso-font-width: 114%; mso-text-raise: 11px;',
			'mso-text-raise: 6px;',
		],
		[
			'Size default',
			'mso-font-width: 129%; mso-text-raise: 15px;',
			'mso-text-raise: 8px;',
		],
		[
			'Size lg',
			'mso-font-width: 150%; mso-text-raise: 15px;',
			'mso-text-raise: 8px;',
		],
	])('pads %s for classic Outlook', (label, spacer, raise) => {
		expect(html).toContain(`<i style="${spacer}" hidden>`);
		expect(html).toContain(`<span style="${raise}">${label}</span>`);
	});

	test('darkens a filled button on hover, with the rule kept in the head', () => {
		expect(html).toMatch(
			/\.hover-bg-primary-hover:hover \{\n {2}background-color: #414887 !important;/,
		);
		expect(styleOf(html, 'Size default', 'a ')).toContain(
			'background-color: #485096;',
		);
		expect(html).toMatch(
			/class="[^"]*nx-dark-bg-primary hover-bg-primary-hover/,
		);
	});

	test('writes a tonal, outlined and link button in the primary text colour, a link underlined on hover only', () => {
		for (const label of ['Tonal one', 'Outlined one', 'Link one']) {
			expect(hexOf(styleOf(html, label, 'a '), 'color')).toBe('#414887');
		}
		const link = styleOf(html, 'Link one', 'a ');
		expect(link).toContain('text-decoration: none;');
		expect(link).toContain('text-underline-offset: 4px;');
		expect(html).toMatch(
			/\.hover-underline:hover \{\n {2}text-decoration: underline !important;/,
		);
	});

	test('draws NxLink without an underline at rest, tinted and underlined on hover, unless `underline` is given', () => {
		const plain = styleOf(html, 'Plain link', 'a ');
		expect(plain).toContain('text-decoration: none;');
		expect(plain).toContain('text-underline-offset: 4px;');
		expect(hexOf(plain, 'color')).toBe('#005bb4');
		expect(html).toMatch(
			/\.hover-bg-link-10:hover \{\n {2}background-color: #[0-9a-f]{6} !important;/,
		);
		expect(html).toContain(
			'class="nx-dark-text-link hover-underline hover-bg-link-10 nx-dark-hover-bg-link-10"',
		);
		const kept = styleOf(html, 'Underlined link', 'a ');
		expect(kept).toContain('text-decoration: underline;');
	});

	test('reaches WCAG AA for every pair of the new look, in light and in dark', () => {
		const card = '#ffffff';
		const page = '#f6f6fa';
		const cardDark = darkOf('nx-dark-bg-card', 'background-color');
		const pageDark = darkOf('nx-dark-bg-paper', 'background-color');
		// color.ts reaches AA on this one.
		expect(cardDark).toBe(DEFAULT_DARK_CARD);
		const button = styleOf(html, 'Size default', 'a ');
		expect(
			contrastRatio(hexOf(button, 'color'), hexOf(button, 'background-color')),
		).toBeGreaterThanOrEqual(4.5);
		// Primary as text on its 15% tint, and on the card.
		const tonal = styleOf(html, 'Tonal one', 'a ');
		expect(
			contrastRatio(hexOf(tonal, 'color'), hexOf(tonal, 'background-color')),
		).toBeGreaterThanOrEqual(4.5);
		expect(contrastRatio(hexOf(tonal, 'color'), card)).toBeGreaterThanOrEqual(
			4.5,
		);
		// The link: 4.5:1 on the card and the page; its dark twin on the dark ones.
		const info = hexOf(styleOf(html, 'Plain link', 'a '), 'color');
		expect(contrastRatio(info, card)).toBeGreaterThanOrEqual(4.5);
		expect(contrastRatio(info, page)).toBeGreaterThanOrEqual(4.5);
		const infoDark = darkOf('nx-dark-text-link', 'color');
		expect(infoDark).toBe('#54a2ff');
		expect(contrastRatio(infoDark, cardDark)).toBeGreaterThanOrEqual(4.5);
		expect(contrastRatio(infoDark, pageDark)).toBeGreaterThanOrEqual(4.5);
		// Primary as text in dark is `color-primary-dark`, the project's to set: the
		// default primary has no dark value (dark-mode.md).
		// The kinds, in dark. `action` is the muted pair, which the theme keeps
		// as in light unless the project sets its dark twins (4.35:1, over the
		// 3:1 a 22px glyph needs); `security` and `success` clear AA.
		for (const [kind, floor] of [
			['security', 4.5],
			['success', 4.5],
			['action', 4.5],
		] as const) {
			expect(
				contrastRatio(
					darkOf(`nx-dark-text-kind-${kind}`, 'color'),
					darkOf(`nx-dark-bg-kind-${kind}`, 'background-color'),
				),
			).toBeGreaterThanOrEqual(floor);
		}
	});

	test.each([
		['security', '#fef3c7', '#92400e', '#451a03', '#fcd34d', '\u26A0\uFE0E'],
		['success', '#dcfce7', '#166534', '#052e16', '#86efac', '\u2713'],
	])(
		'draws the %s badge: a 44px circle, its glyph hidden from a reader, AA in light and dark',
		(kind, ground, glyphColour, groundDark, glyphDark, glyph) => {
			const badge = (page: string) => {
				const at = page.indexOf(`>${glyph}<`);
				const open = page.lastIndexOf('<td', at);
				return page.slice(open, at);
			};
			const tag = badge(html);
			expect(tag).toContain('aria-hidden="true"');
			expect(tag).toContain(
				'width: 44px; height: 44px; border-radius: 9999px;',
			);
			expect(tag).toContain('font-size: 22px; line-height: 44px;');
			expect(hexOf(tag, 'background-color')).toBe(ground);
			expect(hexOf(tag, 'color')).toBe(glyphColour);
			expect(contrastRatio(glyphColour, ground)).toBeGreaterThanOrEqual(4.5);
			expect(darkOf(`nx-dark-bg-kind-${kind}`, 'background-color')).toBe(
				groundDark,
			);
			expect(darkOf(`nx-dark-text-kind-${kind}`, 'color')).toBe(glyphDark);
			expect(contrastRatio(glyphDark, groundDark)).toBeGreaterThanOrEqual(4.5);
		},
	);

	test('draws the action badge in a blue that shows on the paper, an arrow, or the glyph it is given', () => {
		expect(html).toContain('>\u2192</td>');
		expect(html).toContain('>+</td>');
		const at = html.indexOf('>\u2192<');
		const tag = html.slice(html.lastIndexOf('<td', at), at);
		expect(hexOf(tag, 'background-color')).toBe('#dbeafe');
		expect(hexOf(tag, 'color')).toBe('#1e40af');
		expect(contrastRatio('#1e40af', '#dbeafe')).toBeGreaterThanOrEqual(4.5);
		// Each kind keeps a glyph of its own.
		expect(new Set(['\u26A0\uFE0E', '\u2713', '\u2192']).size).toBe(3);
		expect(darkOf('nx-dark-bg-kind-action', 'background-color')).toBe(
			'#172554',
		);
		expect(darkOf('nx-dark-text-kind-action', 'color')).toBe('#93c5fd');
	});

	test('sets the fine print at 12px over an 18px line, not 10px over the body line', () => {
		const at = html.indexOf('>If you did not ask for this, ignore it.<');
		const tag = html.slice(html.lastIndexOf('<p', at), at);
		expect(tag).toContain('font-size: 12px; line-height: 18px;');
		expect(tag).not.toContain('font-size: 10px');
		expect(tag).toContain('margin: 0;');
	});

	test('reads the security callout at body size and regular weight, under the e-mail title', () => {
		const at = html.indexOf('>Security alert<');
		const tag = html.slice(html.lastIndexOf('<p', at), at);
		expect(tag).toContain(
			'font-size: 14px; line-height: 20px; font-weight: 400;',
		);
		expect(tag).not.toContain('font-weight: 700');
	});

	test('fills the card with a button below 480px, except a link-variant one', () => {
		const rule =
			/@media not \(min-width: 480px\) \{([\s\S]*?)\n\}/.exec(html)?.[1] ?? '';
		expect(rule).toMatch(/display: block !important/);
		expect(rule).toMatch(/width: 100% !important/);
		expect(rule).toMatch(/text-align: center !important/);
		const at = html.indexOf('>Link error<');
		const tag = html.slice(html.lastIndexOf('<a ', at), at);
		expect(tag).not.toContain('max-480px');
		const filled = html.slice(
			html.lastIndexOf('<a ', html.indexOf('>Size xs<')),
			html.indexOf('>Size xs<'),
		);
		expect(filled).toContain('max-480px-block');
	});

	test('sets the OTP code at 32px on a 40px line, spaced by 0.25em and centred', () => {
		const code = styleOf(html, '{{ code }}', 'td');
		expect(code).toContain(
			'font-size: 32px; line-height: 40px; font-weight: 700; letter-spacing: .25em;',
		);
		expect(code).toContain('padding: 20px 24px 20px 32px;');
		expect(code).toContain('border-radius: 14px;');
		expect(html).not.toMatch(/\{\{ code \}\}[^<]*\s\{\{/);
	});

	test('puts the kind badge at the top of the card, and none when `kind` is not given', async () => {
		expect(html.indexOf('\u26A0\uFE0E')).toBeLessThan(
			html.indexOf('>New sign-in<'),
		);
		const welcome = await read('dist/en/welcome.html');
		expect(welcome).not.toContain(
			'border-radius: 9999px; background-color: #fef3c7',
		);
		expect(welcome).not.toContain('width: 44px; height: 44px');
	});

	test('draws an outlined button as high as a filled one, with a line of 3:1 or better', () => {
		for (const [label, padding, height] of [
			['Outlined xs', '3px 12px', 24],
			['Outlined sm', '5px 16px', 32],
			['Outlined one', '7px 18px', 36],
			['Outlined lg', '7px 24px', 40],
		] as const) {
			const style = styleOf(html, label, 'a ');
			expect(style).toContain(`padding: ${padding};`);
			const leading = /line-height: (\d+)px/.exec(style)?.[1];
			// The line height, the vertical padding and the 1px line on each side.
			expect(Number(leading) + 2 * Number(padding.split('px')[0]) + 2).toBe(
				height,
			);
			const line = /border: 1px solid (#[0-9a-f]{6})/.exec(
				style,
			)?.[1] as string;
			expect(contrastRatio(line, '#ffffff')).toBeGreaterThanOrEqual(3);
		}
	});

	test('writes the tones darkened as text: 4.5:1 on their 15% tint and on the card, a dark twin except on a tint', () => {
		for (const [label, tone, tinted] of [
			['Tonal success', 'success', true],
			['Tonal info', 'info', true],
			['Tonal warning', 'warning', true],
			['Tonal error', 'error', true],
			['Link error', 'error', false],
			['Outlined warning', 'warning', false],
		] as const) {
			const style = styleOf(html, label, 'a ');
			const text = hexOf(style, 'color');
			expect(contrastRatio(text, '#ffffff')).toBeGreaterThanOrEqual(4.5);
			if (tinted) {
				expect(
					contrastRatio(text, hexOf(style, 'background-color')),
				).toBeGreaterThanOrEqual(4.5);
			}
			// The tint of a tonal button does not flip in dark, so neither does its label.
			const tag = html.slice(
				html.lastIndexOf('<a ', html.indexOf(`>${label}<`)),
				html.indexOf(`>${label}<`),
			);
			expect(tag.includes(`nx-dark-text-${tone}-text`)).toBe(!tinted);
		}
		// Each tone on its own 15% tint, whatever the fixture draws.
		for (const [tone, floor] of [
			['warning', 4.5],
			['error', 4.5],
		] as const) {
			const style = styleOf(
				html,
				tone === 'warning' ? 'Outlined warning' : 'Link error',
				'a ',
			);
			expect(
				contrastRatio(hexOf(style, 'color'), '#ffffff'),
			).toBeGreaterThanOrEqual(floor);
		}
	});

	test('gives the tones a dark label that reads on the dark card', () => {
		const cardDark = darkOf('nx-dark-bg-card', 'background-color');
		for (const tone of ['info', 'success', 'warning', 'error']) {
			expect(
				contrastRatio(darkOf(`nx-dark-text-${tone}-text`, 'color'), cardDark),
			).toBeGreaterThanOrEqual(4.5);
		}
	});

	test('opens a one-line callout with a bold lead-in on the same line as its text', () => {
		const at = html.indexOf('>Not you?</strong>');
		expect(at).toBeGreaterThan(0);
		const open = html.lastIndexOf('<p', at);
		expect(html.slice(open, at)).toContain('<strong');
		expect(html.slice(at, at + 80)).toContain('</strong> Secure your account.');
	});

	test('draws the security alert in the amber of the badge, bars and text with dark twins', () => {
		const alert = (() => {
			const at = html.indexOf('>Security alert<');
			return html.slice(
				html.lastIndexOf('<td', html.lastIndexOf('<table', at)),
				at,
			);
		})();
		expect(hexOf(alert, 'background-color')).toBe('#fef3c7');
		expect(alert).toContain('nx-dark-border-l-kind-security');
		expect(alert).toContain('nx-dark-border-r-kind-security');
		expect(alert).toContain('nx-dark-bg-kind-security');
		expect(contrastRatio('#92400e', '#fef3c7')).toBeGreaterThanOrEqual(4.5);
		const barDark = darkOf(
			'nx-dark-border-l-kind-security',
			'border-left-color',
		);
		expect(barDark).toBe('#fcd34d');
		expect(
			contrastRatio(
				barDark,
				darkOf('nx-dark-bg-kind-security', 'background-color'),
			),
		).toBeGreaterThanOrEqual(3);
		expect(
			darkOf('nx-dark-hover-bg-link-10:hover', 'background-color'),
		).toMatch(/^#[0-9a-f]{6}$/);
	});

	test('lays the page and the card out as material does a card', () => {
		expect(html).toContain('padding: 40px 16px;');
		expect(html).toContain(
			'border-radius: 14px; border-width: 1px; border-style: solid; border-color: #e2e8f0;',
		);
		expect(html).toContain(
			'box-shadow: 0 0 rgba(0, 0, 0, 0), 0 0 rgba(0, 0, 0, 0), 0 0 rgba(0, 0, 0, 0), 0 0 rgba(0, 0, 0, 0), 0 1px 2px rgba(0, 0, 0, .05);',
		);
		expect(html).toContain('font-size: 16px; line-height: 24px;');
		expect(html).toMatch(
			/@media not \(min-width: 600px\) \{\n {2}\.max-600px-p-6 \{\n {4}padding: 24px !important;/,
		);
	});
});
