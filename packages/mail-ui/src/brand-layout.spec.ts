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
				"import { ui, uiCatalogues } from '../../../src/index';",
				'export default defineMailConfig({ plugins: [',
				"  ui({ brand: { name: '{{ brand }}', url: 'https://acme.example', supportUrl: '{{ supportUrl }}', logo: { src: '{{ logoUrl }}' } } }),",
				"  i18n({ locales: ['en', 'fr'], catalogues: [uiCatalogues] }),",
				'] });',
			].join('\n'),
			'maizzle.config.production.ts': [
				"import { productionConfig } from '@softistx/mail-config';",
				"import config from './maizzle.config';",
				"export default productionConfig(config, { output: { path: 'dist-production' } });",
			].join('\n'),
			'locales/en.json': JSON.stringify({ welcome: { subject: 'Welcome' } }),
			'locales/fr.json': JSON.stringify({ welcome: { subject: 'Bienvenue' } }),
			'emails/welcome.vue':
				'<template><NxLayout><NxTypography>Hello</NxTypography></NxLayout></template>',
		};
		for (const [path, content] of Object.entries(files)) {
			mkdirSync(dirname(`${root}/${path}`), { recursive: true });
			writeFileSync(`${root}/${path}`, content);
		}
		await build(root);
		await build(root, '-c', 'maizzle.config.production.ts');
	}, 90_000);

	const html = (locale: string) =>
		Bun.file(`${root}/dist/${locale}/welcome.html`).text();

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
				"import { ui, uiCatalogues } from '../../../src/index';",
				'export default defineMailConfig({ plugins: [',
				"  ui({ brand: { name: 'Acme', supportUrl: 'mailto:help@acme.example', logo: { src: 'https://acme.example/l.png', width: 96 } } }),",
				"  i18n({ locales: ['en'], catalogues: [uiCatalogues] }),",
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
