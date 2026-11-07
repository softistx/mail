import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
	cpSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	BRAND_COLOR_TOKENS,
	brandColors,
	contrast,
	recolor,
} from '@softistx/mail/brand-color';
import { build, cases } from '../test/maizzle-build';

const fixture = fileURLToPath(new URL('../test/fixture', import.meta.url));
const root = `${cases}/recolor`;
const COLORS = [
	'#6366f1',
	'#0f766e',
	'#facc15',
	'#18181b',
	'#ffffff',
	'#ff0000',
];

/** A config over the fixture's e-mails: only `ui`'s options differ. */
const config = (ui: string, out: string) =>
	[
		"import { defineMailConfig } from '@softistx/mail-config';",
		"import { i18n } from '@softistx/mail-i18n';",
		"import { BRAND_COLOR_TOKENS } from '@softistx/mail/brand-color';",
		"import { BRAND_COLOR_AT_SEND, ui, uiCatalogues, uiFooterCatalogues } from '../../../src/index';",
		'void BRAND_COLOR_AT_SEND; void BRAND_COLOR_TOKENS;',
		'export default defineMailConfig({ plugins: [',
		`  ui(${ui}),`,
		"  i18n({ locales: ['en'], catalogues: [uiCatalogues, uiFooterCatalogues] }),",
		`], output: { path: '${out}' } });`,
	].join('\n');

const brand = (color: string | undefined) =>
	`{ name: 'Acme', url: 'https://acme.example', logo: { src: 'https://acme.example/logo.png', width: 96 }${color === undefined ? '' : `, color: ${color}`} }`;

/** Every built file of `dir`, by name. */
function read(dir: string): Record<string, string> {
	const out: Record<string, string> = {};
	const walk = (path: string) => {
		for (const entry of readdirSync(path, { withFileTypes: true })) {
			const full = `${path}/${entry.name}`;
			if (entry.isDirectory()) walk(full);
			else if (entry.name.endsWith('.html')) {
				out[full.slice(dir.length)] = readFileSync(full, 'utf8');
			}
		}
	};
	walk(dir);
	return out;
}

const names = (dir: string) => Object.keys(read(`${root}/${dir}`)).sort();
const MARKER = /<!--nx:brand-colors [^>]*-->/;

describe('a brand colour chosen at send time', () => {
	afterAll(
		() => process.env.KEEP || rmSync(root, { recursive: true, force: true }),
	);

	beforeAll(async () => {
		rmSync(root, { recursive: true, force: true });
		const files: Record<string, string> = {
			'maizzle.config.atsend.ts': config(
				`{ brand: ${brand('BRAND_COLOR_AT_SEND')} }`,
				'dist-atsend',
			),
			'maizzle.config.neutral.ts': config(
				`{ brand: ${brand(undefined)} }`,
				'dist-neutral',
			),
			// The same pipeline with a second sentinel family: every slot token set
			// by the theme (which wins over the brand colour) to #e20c10…, #e20c29.
			'maizzle.config.leak.ts': config(
				`{ brand: ${brand("'#6366f1'")}, theme: Object.fromEntries(BRAND_COLOR_TOKENS.map((t, i) => [t, '#e20c' + (0x10 + i).toString(16)])) }`,
				'dist-leak',
			),
			// A card-dark of the project's own, recorded in the marker.
			'maizzle.config.card.ts': config(
				`{ brand: ${brand('BRAND_COLOR_AT_SEND')}, theme: { 'color-card-dark': '#334155' } }`,
				'dist-card',
			),
		};
		for (const color of COLORS) {
			files[`maizzle.config.lit${color.slice(1)}.ts`] = config(
				`{ brand: ${brand(`'${color}'`)} }`,
				`dist-lit${color.slice(1)}`,
			);
		}
		for (const dir of ['locales', 'emails']) {
			cpSync(`${fixture}/${dir}`, `${root}/${dir}`, { recursive: true });
		}
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
		for (const path of Object.keys(files)) {
			await build(root, '-c', path);
		}
	}, 600_000);

	test('builds the same e-mails as a neutral build', () => {
		expect(names('dist-atsend')).toEqual(names('dist-neutral'));
		expect(names('dist-atsend').length).toBeGreaterThan(5);
	});

	test('writes the marker once, before </head>, and keeps every slot', () => {
		for (const html of Object.values(read(`${root}/dist-atsend`))) {
			expect(html.match(/<!--nx:brand-colors/g)).toHaveLength(1);
			expect(html).toMatch(
				/<!--nx:brand-colors 1 #ffffff #ffffff #020918 #0f172b--><\/head>/,
			);
			expect(html).toContain('#f10d10');
		}
	});

	test('a neutral build holds no slot colour and no marker', () => {
		for (const html of Object.values(read(`${root}/dist-neutral`))) {
			expect(html).not.toContain('#f10d');
			expect(html).not.toMatch(MARKER);
		}
	});

	test.each(COLORS)(
		'recolor(at-send build, %s) is the literal build, byte for byte',
		(color) => {
			const literal = read(`${root}/dist-lit${color.slice(1)}`);
			const atSend = read(`${root}/dist-atsend`);
			expect(Object.keys(literal).sort()).toEqual(Object.keys(atSend).sort());
			for (const [name, html] of Object.entries(atSend)) {
				const done = recolor(html, color);
				expect(done).not.toMatch(MARKER);
				expect(done).not.toContain('#f10d');
				expect(done === literal[name]).toBe(true);
			}
		},
	);

	test('a literal build holds no marker and no slot colour', () => {
		for (const html of Object.values(read(`${root}/dist-lit6366f1`))) {
			expect(html).not.toMatch(MARKER);
			expect(html).not.toContain('#f10d');
		}
	});

	test('leaks nothing: a second set of sentinels gives the same page', () => {
		const normal = (html: string, family: string) =>
			html
				.replace(MARKER, '')
				.replace(
					new RegExp(`#${family}([0-9a-f]{2})`, 'g'),
					(_, hex: string) => `@slot${Number.parseInt(hex, 16) - 0x10}`,
				);
		const a = read(`${root}/dist-atsend`);
		const b = read(`${root}/dist-leak`);
		expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
		for (const [name, html] of Object.entries(a)) {
			expect(normal(html, 'f10d') === normal(b[name] as string, 'e20c')).toBe(
				true,
			);
		}
		// Every slot is used somewhere, or the comparison proves little.
		const all = Object.values(a).join('');
		const used = new Set(all.match(/#f10d[0-9a-f]{2}/g));
		expect(used.size).toBeGreaterThan(18);
	});

	test('records a card-dark of the project in the marker, and reaches AA on it', () => {
		const html = Object.values(read(`${root}/dist-card`))[0] as string;
		expect(html).toContain(
			'<!--nx:brand-colors 1 #ffffff #ffffff #020918 #334155--></head>',
		);
		const done = recolor(html, '#6366f1');
		const colors = brandColors('#6366f1', { cardDark: '#334155' });
		expect(done).toContain(colors['color-link-dark']);
		expect(
			contrast(colors['color-link-dark'], '#334155'),
		).toBeGreaterThanOrEqual(4.5);
	});

	test('the default grounds are the ones a build paints', () => {
		const html = Object.values(read(`${root}/dist-neutral`))[0] as string;
		// card-dark #0f172b and background-dark #020918 come from theme.css.
		expect(html).toContain('#0f172b');
		expect(html).toContain('#020918');
		expect(BRAND_COLOR_TOKENS).toHaveLength(26);
	});
});
