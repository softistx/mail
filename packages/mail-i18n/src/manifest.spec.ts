import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { type Catalogues, checkCatalogues } from './catalogues';
import { buildManifest, emailKey } from './manifest';

const catalogues: Catalogues = {
	en: { welcome: { subject: 'Welcome, {name}' } },
	fr: { welcome: { subject: 'Bienvenue, {name}' } },
};

let out = '';
const defaultsFolders: string[] = [];
afterEach(() => {
	rmSync(out, { recursive: true, force: true });
	for (const dir of defaultsFolders.splice(0))
		rmSync(dir, { recursive: true, force: true });
});

/** Writes `files` under a fresh output folder and builds the manifest of what is there. */
function manifestOf(
	files: Record<string, string>,
	options: {
		catalogues?: Catalogues;
		layout?: 'nested' | 'flat';
		extra?: string[];
		/** What a template gave `placeholder(name, fallback)`, by built file without its extension. */
		defaults?: Record<string, Record<string, string>>;
	} = {},
) {
	const defaultsDir = mkdtempSync(join(tmpdir(), 'mail-i18n-defaults-'));
	for (const [base, names] of Object.entries(options.defaults ?? {})) {
		mkdirSync(dirname(join(defaultsDir, base)), { recursive: true });
		writeFileSync(`${join(defaultsDir, base)}.json`, JSON.stringify(names));
	}
	defaultsFolders.push(defaultsDir);
	out = mkdtempSync(join(tmpdir(), 'mail-i18n-manifest-'));
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(out, path)), { recursive: true });
		writeFileSync(join(out, path), content);
	}
	return buildManifest({
		files: [
			...Object.keys(files).map((path) => join(out, path)),
			...(options.extra ?? []),
		],
		outputDir: out,
		defaultsDir,
		htmlExtension: 'html',
		layout: options.layout ?? 'nested',
		locales: ['en', 'fr'],
		fallbackLocale: 'en',
		messages: checkCatalogues(
			options.catalogues ?? catalogues,
			['en', 'fr'],
			'en',
		),
	});
}

const both = (html: string, text?: string) => ({
	'en/welcome.html': html,
	'fr/welcome.html': html,
	...(text === undefined
		? {}
		: { 'en/welcome.txt': text, 'fr/welcome.txt': text }),
});

describe('buildManifest', () => {
	test('writes formatVersion first, so a reader finds it before any field it may change', () => {
		expect(
			Object.keys(manifestOf(both('<p>{{ code }}</p>', '{{ code }}')))[0],
		).toBe('formatVersion');
	});

	test('records the placeholders, the subject per locale and the files', () => {
		expect(manifestOf(both('<p>{{ code }}</p>', '{{ code }}'))).toEqual({
			formatVersion: 1,
			locales: ['en', 'fr'],
			fallbackLocale: 'en',
			emails: {
				welcome: {
					variables: ['code', 'name'],
					urlVariables: [],
					subject: { en: 'Welcome, {{ name }}', fr: 'Bienvenue, {{ name }}' },
					files: {
						en: { html: 'en/welcome.html', text: 'en/welcome.txt' },
						fr: { html: 'fr/welcome.html', text: 'fr/welcome.txt' },
					},
				},
			},
		});
	});

	test('records the default a template gave a variable, and writes format 2 only then', () => {
		const html = '<p>{{ preheader }}</p>';
		const manifest = manifestOf(both(html, '{{ preheader }}'), {
			defaults: {
				'en/welcome': { preheader: 'Hello {{ name }}' },
				'fr/welcome': { preheader: 'Bonjour {{ name }}' },
			},
		});
		expect(manifest.formatVersion).toBe(2);
		expect(manifest.emails.welcome?.defaults).toEqual({
			en: { preheader: 'Hello {{ name }}' },
			fr: { preheader: 'Bonjour {{ name }}' },
		});
		expect(manifest.emails.welcome?.variables).toEqual(['name', 'preheader']);
		expect(manifestOf(both(html)).formatVersion).toBe(1);
		expect(manifestOf(both(html)).emails.welcome).not.toHaveProperty(
			'defaults',
		);
	});

	test("a default's own placeholders are variables, and a default for a name the files lack is dropped", () => {
		const manifest = manifestOf(both('<p>{{ preheader }}</p>'), {
			defaults: {
				'en/welcome': { preheader: 'Join {{ team }}', unused: 'x' },
				'fr/welcome': { preheader: 'Rejoignez {{ team }}' },
			},
		});
		expect(manifest.emails.welcome?.variables).toEqual([
			'name',
			'preheader',
			'team',
		]);
		expect(manifest.emails.welcome?.defaults?.en).toEqual({
			preheader: 'Join {{ team }}',
		});
	});

	test('a URL variable is one a URL attribute starts with, in any quotes', () => {
		const html = [
			'<a href="{{ link }}">a</a>',
			"<img src='{{ logo }}'>",
			'<td background=" {{ bg }}">',
			'<a href="https://app.test/verify?token={{ token }}">b</a>',
			'<p title="{{ label }}">c</p>',
		].join('');
		const { welcome } = manifestOf(both(html)).emails;
		expect(welcome?.urlVariables).toEqual(['bg', 'link', 'logo']);
		expect(welcome?.variables).toEqual([
			'bg',
			'label',
			'link',
			'logo',
			'name',
			'token',
		]);
	});

	test('a placeholder only in the text part is a variable', () => {
		const { welcome } = manifestOf(
			both('<p>hi</p>', 'Code: {{ code }}'),
		).emails;
		expect(welcome?.variables).toEqual(['code', 'name']);
		expect(welcome?.files.en?.text).toBe('en/welcome.txt');
	});

	test('an e-mail with no text part answers null for it', () => {
		expect(manifestOf(both('<p>hi</p>')).emails.welcome?.files.fr).toEqual({
			html: 'fr/welcome.html',
			text: null,
		});
	});

	test('reads the flat layout', () => {
		const manifest = manifestOf(
			{ 'welcome.en.html': '<p/>', 'welcome.fr.html': '<p/>' },
			{ layout: 'flat' },
		);
		expect(manifest.emails.welcome?.files.fr).toEqual({
			html: 'welcome.fr.html',
			text: null,
		});
	});

	test('fails the build on a file written outside the output folder', () => {
		expect(() =>
			manifestOf(both('<p/>'), { extra: ['/elsewhere/text/welcome.en.txt'] }),
		).toThrow(
			/^i18n: \.\.\/.*welcome\.en\.txt was written outside the output folder — the i18n plugin lays out every e-mail; set no plaintext\.destination and no output path in a template$/,
		);
	});

	test('fails the build on a file the plugin did not lay out', () => {
		expect(() =>
			manifestOf({ ...both('<p/>'), 'custom/welcome.html': '<p/>' }),
		).toThrow(
			new Error(
				'i18n: custom/welcome.html is not where the i18n plugin puts an e-mail — set no output path in a template',
			),
		);
	});

	test('fails the build on an e-mail missing in a locale', () => {
		expect(() => manifestOf({ 'en/welcome.html': '<p/>' })).toThrow(
			new Error('i18n: welcome was not built in fr'),
		);
	});

	test('fails the build on an e-mail that rendered empty', () => {
		expect(() =>
			manifestOf({
				'en/welcome.html': '<p/>',
				'fr/welcome.html':
					'<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN">\n',
			}),
		).toThrow(
			new Error(
				'i18n: fr/welcome.html is empty — a tag of its template resolved to no component; list the plugin that brings it, as ui()',
			),
		);
	});

	test('fails the build on a subject whose argument is not a string', () => {
		expect(() =>
			manifestOf(both('<p/>'), {
				catalogues: {
					en: { welcome: { subject: '{n, number} new' } },
					fr: { welcome: { subject: '{n, number} nouveaux' } },
				},
			}),
		).toThrow(
			new Error(
				"i18n: en: welcome.subject uses {n} as a number — a subject's arguments are placeholders, filled at send time as strings",
			),
		);
	});

	test('fails the build on a subject that chooses on a placeholder', () => {
		expect(() =>
			manifestOf(both('<p/>'), {
				catalogues: {
					en: {
						welcome: { subject: '{kind, select, admin {Hi admin} other {Hi}}' },
					},
					fr: {
						welcome: {
							subject: '{kind, select, admin {Salut admin} other {Salut}}',
						},
					},
				},
			}),
		).toThrow(
			new Error(
				"i18n: en: welcome.subject chooses on {kind} with a select — a subject's arguments are placeholders, which always choose other",
			),
		);
	});
});

describe('emailKey', () => {
	test('is where the messages of an e-mail live', () => {
		expect(emailKey('verify-email')).toBe('verify-email');
		expect(emailKey('auth/reset-password-2')).toBe('auth.reset-password-2');
	});
});

describe('buildManifest — a default that cannot be filled', () => {
	const html = '<p>{{ preheader }}</p><p>{{ team }}</p>';
	const files = () => both(html);

	test('fails the build when a default holds the placeholder of another defaulted variable', () => {
		expect(() =>
			manifestOf(files(), {
				defaults: {
					'en/welcome': { preheader: 'Join {{ team }}', team: 'Core' },
					'fr/welcome': { preheader: 'Rejoignez', team: 'Core' },
				},
			}),
		).toThrow(
			'i18n: en: welcome gives the default of {{ preheader }} a placeholder {{ team }}, which has a default of its own',
		);
	});

	test('fails the build for a default on a variable a URL attribute starts with', () => {
		expect(() =>
			manifestOf(both('<a href="{{ link }}">x</a>'), {
				defaults: { 'fr/welcome': { link: 'https://a.test' } },
			}),
		).toThrow(
			'i18n: fr: welcome gives {{ link }} a default, but a URL attribute starts with it',
		);
	});

	test('fails the build when the variable is a URL attribute only in a later locale', () => {
		expect(() =>
			manifestOf(
				{
					'en/welcome.html': '<p>{{ link }}</p>',
					'fr/welcome.html': '<a href="{{ link }}">x</a>',
				},
				{ defaults: { 'en/welcome': { link: 'https://a.test' } } },
			),
		).toThrow(
			'i18n: en: welcome gives {{ link }} a default, but a URL attribute starts with it',
		);
	});

	test('fails the build when a default holds its own placeholder', () => {
		expect(() =>
			manifestOf(files(), {
				defaults: { 'fr/welcome': { preheader: 'Encore {{ preheader }}' } },
			}),
		).toThrow('i18n: fr: welcome gives the default of {{ preheader }}');
	});
});

describe('buildManifest — a corrupt defaults file', () => {
	test('throws naming the file, the e-mail and the locale', () => {
		out = mkdtempSync(join(tmpdir(), 'mail-i18n-manifest-'));
		const defaultsDir = mkdtempSync(join(tmpdir(), 'mail-i18n-defaults-'));
		defaultsFolders.push(defaultsDir);
		mkdirSync(join(defaultsDir, 'en'));
		writeFileSync(join(defaultsDir, 'en/welcome.json'), '{"preheader":');
		for (const [path, content] of Object.entries(both('<p/>'))) {
			mkdirSync(dirname(join(out, path)), { recursive: true });
			writeFileSync(join(out, path), content);
		}
		expect(() =>
			buildManifest({
				files: Object.keys(both('<p/>')).map((path) => join(out, path)),
				outputDir: out,
				defaultsDir,
				htmlExtension: 'html',
				layout: 'nested',
				locales: ['en', 'fr'],
				fallbackLocale: 'en',
				messages: checkCatalogues(catalogues, ['en', 'fr'], 'en'),
			}),
		).toThrow(
			`i18n: ${join(defaultsDir, 'en/welcome.json')} is not valid JSON — it is written while welcome renders in en`,
		);
	});
});
