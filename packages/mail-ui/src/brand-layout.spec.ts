import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { build, cases, run } from '../test/maizzle-build';

describe('a brand whose logo and help link are known at send time', () => {
	const root = `${cases}/brand-placeholders`;
	afterAll(
		() => process.env.KEEP || rmSync(root, { recursive: true, force: true }),
	);

	beforeAll(async () => {
		rmSync(root, { recursive: true, force: true });
		const files: Record<string, string> = {
			'maizzle.config.ts': [
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui, uiCatalogues, uiFooterCatalogues } from '../../../src/index';",
				'export default defineMailConfig({ plugins: [',
				"  ui({ brand: { name: '{{ brand }}', url: 'https://acme.example', supportUrl: '{{ supportUrl }}', logo: { src: '{{ logoUrl }}' } } }),",
				"  i18n({ locales: ['en', 'fr'], catalogues: [uiCatalogues, uiFooterCatalogues] }),",
				'] });',
			].join('\n'),
			'maizzle.config.production.ts': [
				"import { productionConfig } from '@softistx/mail-config';",
				"import config from './maizzle.config';",
				"export default productionConfig(config, { output: { path: 'dist-production' } });",
			].join('\n'),
			// The project's own css.purge object, with a comment of its own to keep.
			'maizzle.config.purge.ts': [
				"import { defineMailConfig, productionConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui, uiCatalogues, uiFooterCatalogues } from '../../../src/index';",
				'const config = defineMailConfig({ plugins: [',
				"  ui({ brand: { name: '{{ brand }}', supportUrl: '{{ supportUrl }}', logo: { src: '{{ logoUrl }}' } } }),",
				"  i18n({ locales: ['en', 'fr'], catalogues: [uiCatalogues, uiFooterCatalogues] }),",
				"], css: { purge: { doNotRemoveHTMLCommentsWhoseOpeningTagContains: ['keep-me'] } } });",
				"export default productionConfig(config, { output: { path: 'dist-purge' } });",
			].join('\n'),
			// The formatting janus uses (minify) with a short line limit, and the
			// formatter with a narrow width: both wrap at a space.
			'maizzle.config.wrap.ts': [
				"import { defineMailConfig, productionConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui, uiCatalogues, uiFooterCatalogues } from '../../../src/index';",
				'const config = defineMailConfig({ plugins: [',
				"  ui({ brand: { name: '{{ brand }}', supportUrl: '{{ supportUrl }}', logo: { src: '{{ logoUrl }}' } } }),",
				"  i18n({ locales: ['en'], catalogues: [uiCatalogues, uiFooterCatalogues] }),",
				'] });',
				"export default productionConfig(config, { html: { minify: { lineLengthLimit: 40 } }, output: { path: 'dist-wrap' } });",
			].join('\n'),
			'maizzle.config.format.ts': [
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui, uiCatalogues, uiFooterCatalogues } from '../../../src/index';",
				'export default defineMailConfig({ plugins: [',
				"  ui({ brand: { name: '{{ brand }}', supportUrl: '{{ supportUrl }}', logo: { src: '{{ logoUrl }}' } } }),",
				"  i18n({ locales: ['en'], catalogues: [uiCatalogues, uiFooterCatalogues] }),",
				"], html: { format: { printWidth: 20 } }, output: { path: 'dist-format' } });",
			].join('\n'),
			'locales/en.json': JSON.stringify({ welcome: { subject: 'Welcome' } }),
			'locales/fr.json': JSON.stringify({ welcome: { subject: 'Bienvenue' } }),
			'emails/welcome.vue':
				'<template><NxLayout><!--keep-me--><NxTypography>Hello</NxTypography></NxLayout></template>',
		};
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
		await build(root);
		await build(root, '-c', 'maizzle.config.production.ts');
		await build(root, '-c', 'maizzle.config.purge.ts');
		await build(root, '-c', 'maizzle.config.wrap.ts');
		await build(root, '-c', 'maizzle.config.format.ts');
	}, 90_000);

	const html = (locale: string) =>
		Bun.file(`${root}/dist/${locale}/welcome.html`).text();

	test('keeps the logo 120px wide when neither width nor height is given', async () => {
		const en = await html('en');
		expect(en).toMatch(/<img src="{{ logoUrl }}"[^>]*width="120"/);
		expect(en).not.toMatch(/<img src="{{ logoUrl }}"[^>]*height="32"/);
	});

	test('wraps the logo and the wordmark in markers that survive minification', async () => {
		const en = await html('en');
		expect(en).toMatch(
			/<!--nx:if logoUrl-->\s*<img src="{{ logoUrl }}"[^>]*>\s*<!--nx:end logoUrl-->/,
		);
		expect(en).toMatch(
			/<!--nx:unless logoUrl-->[^<]*{{ brand }}[^<]*<!--nx:end logoUrl-->/,
		);
		expect(en).toMatch(
			/<!--nx:if supportUrl-->[\s\S]*<!--nx:end supportUrl-->/,
		);
	});

	test('sets the wordmark at a title size, aligned with the card like the logo', async () => {
		const en = await html('en');
		const at = en.indexOf('<img src="{{ logoUrl }}"');
		const head = en.slice(en.lastIndexOf('<td', at), at);
		expect(head).toContain('text-align: left');
		expect(head).not.toContain('text-align: center');
		expect(en).toMatch(
			/<a href="https:\/\/acme\.example"[^>]*font-size: 24px; line-height: 32px; font-weight: 600;/,
		);
	});

	test('keeps the markers in the minified build too', async () => {
		const en = await Bun.file(`${root}/dist-production/en/welcome.html`).text();
		for (const marker of [
			'<!--nx:if logoUrl-->',
			'<!--nx:unless logoUrl-->',
			'<!--nx:end logoUrl-->',
			'<!--nx:if supportUrl-->',
			'<!--nx:end supportUrl-->',
		]) {
			expect(en).toContain(marker);
		}
	});

	test("keeps the markers and the project's own kept comment with a css.purge object", async () => {
		const en = await Bun.file(`${root}/dist-purge/en/welcome.html`).text();
		expect(en).toContain('<!--keep-me-->');
		for (const marker of [
			'<!--nx:if logoUrl-->',
			'<!--nx:unless logoUrl-->',
			'<!--nx:end logoUrl-->',
			'<!--nx:if supportUrl-->',
		]) {
			expect(en).toContain(marker);
		}
	});

	test('keeps every marker on one line, however the build wraps its lines', async () => {
		for (const dir of ['dist-wrap', 'dist-format']) {
			const en = await Bun.file(`${root}/${dir}/en/welcome.html`).text();
			for (const marker of [
				'<!--nx:if logoUrl-->',
				'<!--nx:unless logoUrl-->',
				'<!--nx:end logoUrl-->',
				'<!--nx:if supportUrl-->',
				'<!--nx:end supportUrl-->',
			]) {
				expect(en, `${dir}: ${marker}`).toContain(marker);
			}
			// No comment of the family is left broken across lines.
			expect(en).not.toMatch(/<!--\s*nx:[^>]*\n[^>]*-->/);
		}
	});

	test('counts the placeholders as variables and the markers as none', async () => {
		const manifest = JSON.parse(
			await Bun.file(`${root}/dist/mail-manifest.json`).text(),
		);
		const email = manifest.emails.welcome;
		expect([...email.urlVariables].sort()).toEqual(['logoUrl', 'supportUrl']);
		expect([...email.variables].sort()).toEqual([
			'brand',
			'logoUrl',
			'supportUrl',
		]);
	});

	test('writes the help line of the text on one line', async () => {
		const text = await Bun.file(`${root}/dist/en/welcome.txt`).text();
		const lines = text
			.split('\n')
			.filter((line) => line.includes('{{ supportUrl }}'));
		expect(lines).toEqual(['Need help? {{ supportUrl }}']);
		expect(text).not.toContain('nx:');
		expect(text).not.toContain('Contact us');
	});

	test('says it in French, sent by the brand with its link', async () => {
		const fr = await html('fr');
		expect(fr).toContain('Envoyé par');
		expect(fr).toContain("Besoin d'aide ? Contactez-nous");
	});
});

describe('a brand with a literal logo and help link', () => {
	const root = `${cases}/brand-literals`;
	afterAll(
		() => process.env.KEEP || rmSync(root, { recursive: true, force: true }),
	);

	beforeAll(async () => {
		rmSync(root, { recursive: true, force: true });
		const files: Record<string, string> = {
			'maizzle.config.ts': [
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui, uiCatalogues, uiFooterCatalogues } from '../../../src/index';",
				'export default defineMailConfig({ plugins: [',
				"  ui({ brand: { name: 'Acme', supportUrl: 'mailto:help@acme.example', logo: { src: 'https://acme.example/l.png', width: 96 } } }),",
				"  i18n({ locales: ['en'], catalogues: [uiCatalogues, uiFooterCatalogues] }),",
				'] });',
			].join('\n'),
			'locales/en.json': JSON.stringify({ welcome: { subject: 'Welcome' } }),
			'emails/welcome.vue':
				'<template><NxLayout reason="Because."><NxTypography>Hello</NxTypography></NxLayout></template>',
		};
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
		await build(root);
	}, 60_000);

	test('gives the logo a 32px height, and writes no marker', async () => {
		const en = await Bun.file(`${root}/dist/en/welcome.html`).text();
		expect(en).toContain('height="32"');
		expect(en).toContain('width="96"');
		expect(en).toMatch(/<img[^>]*height: 32px/);
		expect(en).not.toContain('nx:');
		expect(en).toContain('mailto:help@acme.example');
		expect(en).toContain('Because.');
	});
});

describe('a locale the shared messages do not cover', () => {
	const root = `${cases}/brand-de`;
	afterAll(
		() => process.env.KEEP || rmSync(root, { recursive: true, force: true }),
	);

	test('builds without the new footer keys', async () => {
		rmSync(root, { recursive: true, force: true });
		const files: Record<string, string> = {
			'maizzle.config.ts': [
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui } from '../../../src/index';",
				"export default defineMailConfig({ plugins: [ui({ brand: { name: 'Acme', url: 'https://acme.example' } }), i18n({ locales: ['de'] })] });",
			].join('\n'),
			'locales/de.json': JSON.stringify({
				welcome: { subject: 'Willkommen' },
				common: { footer: { why: 'Du hast ein Konto bei {brand}.' } },
			}),
			'emails/welcome.vue':
				'<template><NxLayout><NxTypography>Hallo</NxTypography></NxLayout></template>',
		};
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
		await build(root);
		const de = await Bun.file(`${root}/dist/de/welcome.html`).text();
		expect(de).toContain('Du hast ein Konto bei Acme.');
		expect(de).not.toContain('Sent by');
	}, 60_000);
});

describe('an en project whose own catalogues lack common.footer.sent-by', () => {
	const root = `${cases}/brand-en-own`;
	afterAll(
		() => process.env.KEEP || rmSync(root, { recursive: true, force: true }),
	);
	const write = (layout: string) => {
		rmSync(root, { recursive: true, force: true });
		const files: Record<string, string> = {
			'maizzle.config.ts': [
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui } from '../../../src/index';",
				"export default defineMailConfig({ plugins: [ui({ brand: { name: 'Acme', url: 'https://acme.example' } }), i18n({ locales: ['en'] })] });",
			].join('\n'),
			'locales/en.json': JSON.stringify({
				welcome: { subject: 'Welcome' },
				common: { footer: { why: 'You have an account with {brand}.' } },
			}),
			'emails/welcome.vue': `<template>${layout}<NxTypography>Hi</NxTypography></NxLayout></template>`,
		};
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
	};

	test('keeps building, with no "Sent by" line', async () => {
		write('<NxLayout>');
		await build(root);
		const en = await Bun.file(`${root}/dist/en/welcome.html`).text();
		expect(en).toContain('You have an account with Acme.');
		expect(en).not.toContain('Sent by');
	}, 60_000);

	test('fails with sentBy, naming the key', async () => {
		write('<NxLayout :sent-by="true">');
		const { code, output } = await run(root, 'build');
		expect(code).not.toBe(0);
		expect(output).toContain(
			"calls t('common.footer.sent-by'), which is not a key of the catalogues",
		);
	}, 60_000);
});

describe('a project that lists uiCatalogues and not uiFooterCatalogues, with a support URL', () => {
	const root = `${cases}/brand-no-footer-keys`;
	afterAll(
		() => process.env.KEEP || rmSync(root, { recursive: true, force: true }),
	);

	test('builds in en and de, with no "Sent by" and no help line', async () => {
		rmSync(root, { recursive: true, force: true });
		const files: Record<string, string> = {
			'maizzle.config.ts': [
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui, uiCatalogues } from '../../../src/index';",
				"export default defineMailConfig({ plugins: [ui({ brand: { name: 'Acme', supportUrl: 'https://acme.example/help' } }), i18n({ locales: ['en', 'de'], catalogues: [uiCatalogues] })] });",
			].join('\n'),
			// A 1.4-era de.json: the keys of uiCatalogues, none of the footer's new ones.
			'locales/de.json': JSON.stringify({
				welcome: { subject: 'Willkommen' },
				common: {
					greeting: 'Hallo {name},',
					footer: { why: 'Konto bei {brand}.', ignore: 'Ignorieren.' },
					'avatar-group': { more: '{count, plural, other {# weitere}}' },
					timeline: { empty: 'Keine Aktivität' },
					metrics: {
						'of-target': 'von {target}',
						'this-period': 'Diese Periode',
						'last-period': 'Letzte Periode',
					},
					'see-also': 'Siehe auch',
					'count-badge': {
						label: '{count, plural, other {# Benachrichtigungen}}',
					},
					attributes: 'Attribute',
					'file-list': {
						empty: 'Keine Dateien',
						download: 'Laden',
						size: '{size} {unit, select, other {B}}',
					},
					'postal-address': 'Adresse',
					'opening-hours': {
						label: 'Öffnungszeiten',
						closed: 'Geschlossen',
						days: {
							sunday: 'So',
							monday: 'Mo',
							tuesday: 'Di',
							wednesday: 'Mi',
							thursday: 'Do',
							friday: 'Fr',
							saturday: 'Sa',
						},
					},
					contacts: {
						label: 'Kontakte',
						types: {
							email: 'E-Mail',
							fax: 'Fax',
							mobile: 'Mobil',
							phone: 'Telefon',
							website: 'Web',
						},
					},
					rating: { star: '{value} von {max}' },
				},
			}),
			'locales/en.json': JSON.stringify({ welcome: { subject: 'Welcome' } }),
			'emails/welcome.vue':
				'<template><NxLayout><NxTypography>Hi</NxTypography></NxLayout></template>',
		};
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
		await build(root);
		for (const locale of ['en', 'de']) {
			const html = await Bun.file(`${root}/dist/${locale}/welcome.html`).text();
			expect(html).not.toContain('Sent by');
			expect(html).not.toContain('Need help');
			expect(html).not.toContain('nx:');
			const text = await Bun.file(`${root}/dist/${locale}/welcome.txt`).text();
			expect(text).not.toContain('Need help');
		}
	}, 60_000);
});

describe('a project whose i18n globals have t but no has', () => {
	const root = `${cases}/brand-no-has`;
	afterAll(
		() => process.env.KEEP || rmSync(root, { recursive: true, force: true }),
	);

	test('builds with no "Sent by" line, as an older mail-i18n would', async () => {
		rmSync(root, { recursive: true, force: true });
		const files: Record<string, string> = {
			'maizzle.config.ts': [
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { ui } from '../../../src/index';",
				"export default defineMailConfig({ plugins: [ui({ brand: { name: 'Acme' } })], vue: { globalProperties: { locale: 'en', t: (key: string) => key } } });",
			].join('\n'),
			'emails/welcome.vue':
				'<template><NxLayout><NxTypography>Hi</NxTypography></NxLayout></template>',
		};
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
		await build(root);
		const html = await Bun.file(`${root}/dist/welcome.html`).text();
		expect(html).toContain('common.footer.why');
		expect(html).not.toContain('Sent by');
		expect(html).not.toContain('common.footer.sent-by');
	}, 60_000);
});
