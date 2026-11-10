import { beforeAll, describe, expect, test } from 'bun:test';
import {
	cpSync,
	mkdirSync,
	readdirSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MailRefused } from '@softistx/mail';
import {
	createMailRenderer,
	MANIFEST_FORMAT as READS,
} from '@softistx/mail/renderer';
import { MANIFEST_FORMAT as WRITES } from '@softistx/mail-i18n';
import { uiCatalogues } from '@softistx/mail-ui';
import { serveMaizzle } from '../test/maizzle-serve';
import { PRESETS, presetCatalogues } from './presets';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixture = `${root}test/fixture`;
const packaged = `${root}test/packaged`;
const maizzle = `${root}node_modules/.bin/maizzle`;

async function build(...args: string[]): Promise<void> {
	await buildIn(fixture, ...args);
}

async function buildIn(cwd: string, ...args: string[]): Promise<void> {
	const child = Bun.spawn([maizzle, 'build', ...args], {
		cwd,
		stdout: 'pipe',
		stderr: 'pipe',
	});
	const [code, stdout, stderr] = await Promise.all([
		child.exited,
		new Response(child.stdout).text(),
		new Response(child.stderr).text(),
	]);
	if (code !== 0) throw new Error(`maizzle build failed:\n${stdout}${stderr}`);
}

const read = (path: string) => Bun.file(`${fixture}/${path}`).text();

/**
 * Installs a workspace package in test/packaged/node_modules as npm would: a
 * real folder, not a link to the workspace, with its dependencies beside it.
 */
function install(name: string, files: readonly string[]): void {
	const from = fileURLToPath(new URL(`../../${name}/`, import.meta.url));
	const to = `${packaged}/node_modules/@nxgt/${name}`;
	mkdirSync(to, { recursive: true });
	for (const file of files)
		cpSync(`${from}${file}`, `${to}/${file}`, { recursive: true });
	symlinkSync(`${from}node_modules`, `${to}/node_modules`);
}

describe('the presets, built by a project', () => {
	beforeAll(async () => {
		for (const dir of [
			'dist',
			'dist-override',
			'dist-production',
			'dist-brand',
			'.maizzle',
		]) {
			rmSync(`${fixture}/${dir}`, { recursive: true, force: true });
		}
		await build();
		await build('-c', 'maizzle.config.override.ts');
		await build('-c', 'maizzle.config.production.ts');
		await build('-c', 'maizzle.config.brand.ts');
	}, 180_000);

	test('samples/ is what the build writes — run `bun run samples` after a change', async () => {
		for (const locale of ['en', 'fr']) {
			const built = readdirSync(`${fixture}/dist/${locale}`)
				.filter((file) => file.endsWith('.html'))
				.sort();
			expect(built).toEqual(PRESETS.map((name) => `${name}.html`).sort());
			expect(readdirSync(`${root}samples/${locale}`).sort()).toEqual(built);
			for (const file of built) {
				expect({ file, html: await read(`dist/${locale}/${file}`) }).toEqual({
					file,
					html: await Bun.file(`${root}samples/${locale}/${file}`).text(),
				});
			}
		}
	});

	test.each([
		['en', ['Device', 'Location', 'Time']],
		['fr', ['Appareil', 'Lieu', 'Heure']],
	])(
		'keeps the detail labels whole at 360px in %s: no break inside a word',
		async (locale, labels) => {
			// <body> sets `word-break: break-word`, which lets a table shrink a
			// label cell to one letter when its value is long (360px, "Appareil"
			// became "Apparei" / "l"). A label cell must not wrap or break.
			for (const preset of ['new-sign-in', 'sign-up-attempted']) {
				const html = await read(`dist/${locale}/${preset}.html`);
				// sign-up-attempted has no Location row (the second label).
				const rows =
					preset === 'sign-up-attempted'
						? labels.filter((_, i) => i !== 1)
						: labels;
				for (const label of rows) {
					const cell = new RegExp(
						`<td[^>]*style="([^"]*)"[^>]*>${label}</td>`,
					).exec(html);
					expect(cell, `${preset} ${label}`).not.toBeNull();
					expect(cell?.[1]).toContain('white-space: nowrap');
					expect(cell?.[1]).toContain('word-break: normal');
				}
			}
		},
	);

	test.each([
		['en', 'If this was not you, secure your account now.'],
		['fr', "Si ce n'était pas vous, sécurisez votre compte dès maintenant."],
	])(
		'says the not-you line at most once per e-mail, and keeps a button label short enough for one line at 360px in %s',
		async (locale, notYou) => {
			for (const preset of PRESETS) {
				const html = await read(`dist/${locale}/${preset}.html`);
				expect(html.split(notYou).length - 1, preset).toBeLessThanOrEqual(1);
				for (const [, label] of html.matchAll(
					/<span style="mso-text-raise: \d+px;">([^<]+)<\/span>/g,
				)) {
					expect(
						(label as string).length,
						`${preset}: ${label}`,
					).toBeLessThanOrEqual(32);
				}
			}
		},
	);

	test.each([
		['en', 'Reset my password', 'Not you?', 'Secure your account now.'],
		[
			'fr',
			'Réinitialiser mon mot de passe',
			'Pas vous ?',
			'Sécurisez votre compte dès maintenant.',
		],
	])(
		'labels the sign-up-attempted button with its action, and opens the one-line callout with a bold lead-in in %s',
		async (locale, action, lead, rest) => {
			const html = await read(`dist/${locale}/sign-up-attempted.html`);
			expect(html).toContain(`>${action}</span>`);
			expect(action.length).toBeLessThanOrEqual(32);
			for (const preset of ['password-changed', 'two-factor-disabled']) {
				const mail = await read(`dist/${locale}/${preset}.html`);
				expect(mail, preset).toMatch(
					new RegExp(
						`<strong[^>]*>${lead.replace('?', '\\?')}</strong> ${rest}`,
					),
				);
			}
		},
	);

	test.each(['en', 'fr'])(
		'sets the expiry line as a muted caption under the action in %s',
		async (locale) => {
			for (const preset of ['verify-email', 'reset-password', 'magic-link']) {
				const html = await read(`dist/${locale}/${preset}.html`);
				const at = html.indexOf('{{ expiresIn }}');
				const open = html.lastIndexOf('<p', at);
				const style = html.slice(open, at);
				expect(style, preset).toContain('font-size: 12px');
				expect(style, preset).toContain('line-height: 18px');
				expect(style, preset).toContain('color: #');
				expect(html.indexOf('href="{{ link }}"'), preset).toBeLessThan(at);
			}
		},
	);

	test('a brand colour gives the button its ground with a text at AA, and the links their colour, in light and dark', async () => {
		// #6366f1 reads 4.47:1 with white, so mail-ui darkens the ground to
		// #6163eb (4.5:1 or more with white); the links get their own AA shades.
		const html = await read('dist-brand/en/verify-email.html');
		const neutral = await read('dist/en/verify-email.html');
		const button =
			/<a style="([^"]*)" href="\{\{ link \}\}"/.exec(html)?.[1] ?? '';
		expect(button).toContain('background-color: #6163eb');
		expect(button).toContain('color: #ffffff;');
		const link =
			/<a href="\{\{ link \}\}" class="nx-dark-text-link[^"]*" style="([^"]*)"/.exec(
				html,
			)?.[1] ?? '';
		expect(link).toContain('color: #5e61e5');
		expect(html).toMatch(
			/\.nx-dark-text-link \{\n {2}color: #989af6 !important/,
		);
		expect(neutral).not.toContain('#6163eb');
		// Without `presetLeadIns` the callout keeps its one sentence.
		const callout = await read('dist-brand/en/password-changed.html');
		expect(callout).toContain('If this was not you, secure your account now.');
		expect(callout).not.toContain('Not you?');
	});

	test('writes each preset in each locale, with its placeholders kept', async () => {
		const fr = await read('dist/fr/new-sign-in.html');
		expect(fr).toContain('<html lang="fr"');
		expect(fr).toContain('Nouvelle connexion à votre compte');
		expect(fr).toContain('>{{ device }}</td>');
		expect(fr).toContain('href="{{ link }}"');
		expect(await read('dist/en/sign-in-code.html')).toContain(
			'{{ code }}</td>',
		);
	});

	test('the manifest names each preset, its variables and its subject', async () => {
		const { emails } = JSON.parse(await read('dist/mail-manifest.json'));
		expect(Object.keys(emails).sort()).toEqual([...PRESETS].sort());
		expect(emails.invitation.variables).toEqual([
			'expiresIn',
			'inviter',
			'link',
			'organization',
			'preheader',
		]);
		expect(emails.invitation.subject.fr).toBe(
			'{{ inviter }} vous invite à rejoindre {{ organization }}',
		);
		expect(emails['sign-in-code'].urlVariables).toEqual([]);
		expect(emails['sign-up-attempted'].variables).toEqual([
			'device',
			'link',
			'name',
			'preheader',
			'time',
		]);
		expect(emails['sign-up-attempted'].urlVariables).toEqual(['link']);
	});

	test('each preset whose link or code expires takes expiresIn, in its HTML and its text', async () => {
		const { emails } = JSON.parse(await read('dist/mail-manifest.json'));
		const expiring = Object.keys(emails)
			.filter((name) => emails[name].variables.includes('expiresIn'))
			.sort();
		expect(expiring).toEqual([
			'account-deleted',
			'confirm-action',
			'confirm-new-email',
			'invitation',
			'magic-link',
			'reset-password',
			'sign-in-code',
			'verify-email',
		]);
		expect(await read('dist/en/magic-link.html')).toContain(
			'This link expires in {{ expiresIn }}.',
		);
		expect(await read('dist/fr/sign-in-code.txt')).toContain(
			'Ce code expire dans {{ expiresIn }}.',
		);
	});

	test('a minified build keeps a table row on one line in the text part', async () => {
		const text = await read('dist-production/en/new-sign-in.txt');
		expect(text).toContain('Device {{ device }}\nLocation {{ location }}\n');
	});

	test("builds only the presets asked for, the project's template replacing one", async () => {
		const { emails } = JSON.parse(
			await read('dist-override/mail-manifest.json'),
		);
		expect(Object.keys(emails).sort()).toEqual(['sign-in-code', 'welcome']);
		expect(await read('dist-override/en/welcome.html')).toContain(
			'data-welcome="project"',
		);
	});

	test("the project's catalogue overrides a preset's message, key by key", async () => {
		const en = await read('dist-override/en/sign-in-code.html');
		expect(en).toContain('Here is your code');
		expect(en).toContain('Enter this code to sign in to Acme. It works once.');
		expect(await read('dist-override/fr/sign-in-code.html')).toContain(
			'Votre code de connexion',
		);
	});

	test('the renderer reads the manifest format the plugin writes: the two copies of MANIFEST_FORMAT agree', () => {
		expect(READS).toBe(WRITES);
	});

	test('every preset takes `preheader` as an optional variable, the catalogue text being its default', async () => {
		const { emails } = JSON.parse(await read('dist/mail-manifest.json'));
		for (const name of PRESETS) {
			expect(emails[name].variables, name).toContain('preheader');
			for (const locale of ['en', 'fr']) {
				expect(
					typeof emails[name].defaults[locale].preheader,
					`${name} ${locale}`,
				).toBe('string');
			}
		}
		expect(await read('generated/mail.ts')).toContain(
			'readonly preheader?: string | number',
		);
	});

	test('a send gives the hidden preheader line and the first paragraph of the text part, else the catalogue text stays', () => {
		const mails = createMailRenderer({ dir: `${fixture}/dist` });
		const base = {
			name: 'Ada',
			link: 'https://acme.example/v',
			expiresIn: '1 h',
		};
		const hidden = (html: string) =>
			/<div style="display:none;">(.*?)&#8199;/.exec(html)?.[1];

		const kept = mails.render('verify-email', base);
		expect(hidden(kept.html)).toBe('One click to confirm your address.');
		expect(kept.text.startsWith('One click to confirm your address.\n')).toBe(
			true,
		);

		const custom = mails.render('verify-email', {
			...base,
			preheader: 'Custom <line> & more',
		});
		expect(hidden(custom.html)).toBe('Custom &lt;line&gt; &amp; more');
		expect(custom.text.startsWith('Custom <line> & more\n')).toBe(true);
		expect(custom.html).not.toContain('One click to confirm');
		expect(custom.html).not.toContain('{{');

		const fr = mails.render('verify-email', base, { locale: 'fr' });
		expect(fr.text.startsWith('Un clic pour confirmer votre adresse.')).toBe(
			true,
		);
	});

	test("a default preheader with arguments is filled from the send's variables", () => {
		const mails = createMailRenderer({ dir: `${fixture}/dist` });
		const sent = mails.render('invitation', {
			inviter: 'Grace',
			organization: 'Analytical & Co',
			link: 'https://acme.example/join',
			expiresIn: '7 days',
		});
		expect(sent.text.startsWith('Join Analytical & Co on Acme.')).toBe(true);
		expect(sent.html).toContain('>Join Analytical &amp; Co on Acme.');
	});

	test('@softistx/mail renders the build in both locales, filling and escaping each value', () => {
		const mails = createMailRenderer({ dir: `${fixture}/dist` });
		expect(mails.emails).toEqual([...PRESETS].sort());
		const variables = {
			inviter: 'Grace <script>',
			organization: 'Analytical & Co',
			link: 'https://acme.example/join?token=t0k&x=1',
			expiresIn: '7 days',
		};
		const en = mails.render('invitation', variables);
		expect(en.subject).toBe(
			'Grace <script> invited you to join Analytical & Co',
		);
		expect(en.html).toContain('<html lang="en"');
		expect(en.html).toContain('Grace &lt;script&gt;');
		expect(en.html).toContain(
			'href="https://acme.example/join?token=t0k&amp;x=1"',
		);
		expect(en.html).not.toContain('{{');
		expect(en.text).toContain(
			'Grace <script> invited you to join Analytical & Co',
		);
		expect(en.html).toContain('This invitation expires in 7 days.');
		expect(en.text).toContain('This invitation expires in 7 days.');
		const fr = mails.render('invitation', variables, { locale: 'fr' });
		expect(fr.subject).toBe(
			'Grace <script> vous invite à rejoindre Analytical & Co',
		);
		expect(fr.html).toContain('<html lang="fr"');
		expect(fr.text).toContain('Cette invitation expire dans 7 days.');
		expect(fr.text).not.toContain('{{');
		expect(() =>
			mails.render('magic-link', {
				link: 'javascript:alert(1)',
				expiresIn: '1 hour',
			}),
		).toThrow(MailRefused);
		const code = mails.render(
			'sign-in-code',
			{ code: '621739', expiresIn: '10 minutes' },
			{ locale: 'fr' },
		);
		expect(code.html).toContain('Ce code expire dans 10 minutes.');
		expect(code.text).toContain('Ce code expire dans 10 minutes.');
		expect(() =>
			mails.render('magic-link', { link: 'https://acme.example/in' }),
		).toThrow('render: magic-link needs the variable expiresIn');
	});

	test('caniemail reports for Gmail, Outlook and Apple Mail only the known partial support', async () => {
		const server = await serveMaizzle(maizzle, fixture);
		try {
			const base = `${server.origin}/__maizzle/compatibility`;
			for (const name of PRESETS) {
				// The endpoint takes the file's path after its own, so an absolute
				// one follows a second slash.
				const issues: { slug: string }[] = await fetch(
					`${base}/${root}emails/${name}.vue`,
				).then((response) => response.json());
				expect({ name, slugs: issues.map((issue) => issue.slug) }).toEqual({
					name,
					// The layout's kind badge hides its glyph from a reader.
					slugs: ['html-align', 'html-aria-hidden'],
				});
			}
		} finally {
			await server.stop();
		}
	}, 120_000);
});

describe('a project of the 1.x line: uiCatalogues, presetCatalogues and a de.json without the new keys', () => {
	const old = `${root}test/.cases/old-de`;

	test('keeps building: the reason and the footer lines are opt-in, not new keys of the fallback catalogues', async () => {
		rmSync(old, { recursive: true, force: true });
		mkdirSync(`${old}/locales`, { recursive: true });
		writeFileSync(
			`${old}/maizzle.config.ts`,
			[
				"import { defineMailConfig } from '@softistx/mail-config';",
				"import { i18n } from '@softistx/mail-i18n';",
				"import { ui, uiCatalogues } from '@softistx/mail-ui';",
				"import { presets } from '../../../src/index';",
				"const mails = presets({ only: ['sign-in-code'] });",
				"export default defineMailConfig({ plugins: [ui({ brand: { name: 'Acme', supportUrl: 'https://acme.example/help' } }), i18n({ locales: ['en', 'de'], catalogues: [uiCatalogues, mails.catalogues], templates: [mails.templates] })] });",
			].join('\n'),
		);
		// A de.json written against 1.4: every key the catalogues had then, with
		// the English text standing in for a translation.
		const pick = (catalogue: Record<string, unknown> | undefined) =>
			catalogue ?? {};
		writeFileSync(
			`${old}/locales/de.json`,
			JSON.stringify({
				...pick(uiCatalogues.en),
				...Object.fromEntries(
					Object.entries(pick(presetCatalogues.en)).filter(([key]) =>
						['presets', 'sign-in-code'].includes(key),
					),
				),
			}),
		);
		writeFileSync(`${old}/locales/en.json`, '{}');
		await buildIn(old);
		for (const locale of ['en', 'de']) {
			const html = await Bun.file(
				`${old}/dist/${locale}/sign-in-code.html`,
			).text();
			// The shared reason stands in for the preset's own; no footer line is invented.
			expect(html).toContain('You received this e-mail because');
			expect(html).not.toContain('Sent by');
			expect(html).not.toContain('Need help');
		}
	}, 120_000);
});

describe('the presets, installed from npm', () => {
	beforeAll(async () => {
		for (const dir of [
			'dist',
			'dist-project',
			'components',
			'node_modules',
			'.maizzle',
		]) {
			rmSync(`${packaged}/${dir}`, { recursive: true, force: true });
		}
		// Maizzle leaves unresolved every tag of a file under node_modules: the
		// e-mails would build empty unless ui() resolves them itself.
		install('mail-ui', ['package.json', 'dist', 'components', 'theme.css']);
		install('mail-presets', ['package.json', 'dist', 'emails']);
		await buildIn(packaged);
		mkdirSync(`${packaged}/components`);
		await Bun.write(
			`${packaged}/components/nx-button.vue`,
			'<template><a data-project-button><slot /></a></template>\n',
		);
		await buildIn(packaged, '-c', 'maizzle.config.project.ts');
	}, 240_000);

	test('builds what the workspace builds, byte for byte', async () => {
		for (const locale of ['en', 'fr']) {
			for (const name of PRESETS) {
				const file = `${locale}/${name}.html`;
				expect({
					file,
					html: await Bun.file(`${packaged}/dist/${file}`).text(),
				}).toEqual({
					file,
					html: await Bun.file(`${root}samples/${file}`).text(),
				});
			}
		}
	});

	test("the project's components/nx-button.vue replaces ours in an installed template", async () => {
		expect(
			await Bun.file(`${packaged}/dist-project/en/magic-link.html`).text(),
		).toContain('data-project-button');
	});
});
