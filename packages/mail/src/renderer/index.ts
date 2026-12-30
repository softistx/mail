/**
 * `@softistx/mail/renderer` — fills the files `maizzle build` wrote with
 * `@softistx/mail-i18n`. Its own entry because it reads them with `node:fs`: the
 * main entry, which every transport imports, stays free of Node built-ins.
 */

import { pickLocale, type WantedLocales } from '../locale';
import type { Rendered } from '../types';
import { escapeHtml, fill, LINE_BREAKS } from './fill';
import {
	type Email,
	isObject,
	MANIFEST_FORMAT,
	readEmail,
	readManifest,
} from './manifest';
import { builtOf, type MailFiles, type MailRendererSource } from './source';
import { checkVariables } from './variables';

export { MANIFEST_FORMAT };

/**
 * A value only known at send time. A number is written as `String(n)`; any
 * other type is refused, so an object never renders as `[object Object]`.
 */
export type MailVariables = Readonly<Record<string, string | number>>;

/**
 * The e-mails of a build, each with the variables it takes: the `MailEmails`
 * that `@softistx/mail-i18n` writes in `generated/mail.ts`.
 */
export type MailEmailsOf<E> = { readonly [K in keyof E]: MailVariables };

/** What any build takes, when the renderer is not given its `MailEmails`. */
export type AnyMailEmails = Readonly<Record<string, MailVariables>>;

/**
 * `render`'s arguments after the e-mail's name: its variables, which may be
 * left out when it takes none, and the options. An e-mail without variables
 * is `Readonly<Record<string, never>>`, as `@softistx/mail-i18n`'s
 * `rendererTypes()` writes it: change both together.
 */
export type RenderArguments<V> =
	Readonly<Record<string, never>> extends V
		? [variables?: V, options?: RenderOptions]
		: [variables: V, options?: RenderOptions];

export type { MailFiles, MailRendererSource };

export type MailRendererOptions = MailRendererSource & MailRendererCommon;

interface MailRendererCommon {
	/**
	 * The locales wanted, most wanted first, asked at each render — as
	 * `@nxgt/i18n`'s language provider: `() => user.locale`, or a Hono
	 * handler's `() => c.get('language')`. Picked with `pickLocale`. Default:
	 * none, so the fallback locale.
	 */
	readonly getLanguage?: () => WantedLocales;
	/** The locale when none wanted is built. Default the manifest's. */
	readonly fallbackLocale?: string;
}

export interface RenderOptions {
	/** Render in this locale, one the build wrote, rather than asking `getLanguage`. */
	readonly locale?: string;
}

/**
 * Given the build's `MailEmails`, an unknown e-mail, a missing or unknown
 * variable, or a number for a URL is a compile error; without it, any name
 * and any variables compile, and the same mistakes throw.
 */
export interface MailRenderer<E extends MailEmailsOf<E> = AnyMailEmails> {
	/** The e-mails of the build, sorted, as `['reset-password', 'verify-email']`. */
	readonly emails: readonly (keyof E & string)[];
	/** The locales of the build. */
	readonly locales: readonly string[];
	/**
	 * `email` in the wanted locale, every `{{ variable }}` filled: escaped in
	 * `html`, as is in `text` and the subject. A missing or unknown variable,
	 * an unknown e-mail or locale **throws** an `Error`; a URL variable that
	 * is not an `http:`, `https:` or `mailto:` URL throws `MailRefused`.
	 */
	render<N extends keyof E & string>(
		email: N,
		...rest: RenderArguments<E[N]>
	): Rendered;
}

function checkOptions(options: MailRendererOptions): void {
	if (!isObject(options)) {
		throw new TypeError(
			"createMailRenderer: options must be an object, as { dir: 'dist' }",
		);
	}
	if ((options.dir === undefined) === (options.files === undefined)) {
		throw new TypeError(
			'createMailRenderer: give exactly one of dir (a build folder) and files (the build as a map of path to content)',
		);
	}
	if (options.files !== undefined) {
		if (
			!isObject(options.files) ||
			!Object.values(options.files).every(
				(content) => typeof content === 'string',
			)
		) {
			throw new TypeError(
				'createMailRenderer: files must be an object of relative path to file content, as { "mail-manifest.json": "…" }',
			);
		}
	} else if (typeof options.dir !== 'string' || options.dir.trim() === '') {
		throw new TypeError(
			'createMailRenderer: dir must be the folder maizzle build wrote, as dist',
		);
	}
	if (
		options.getLanguage !== undefined &&
		typeof options.getLanguage !== 'function'
	) {
		throw new TypeError(
			'createMailRenderer: getLanguage must be a function that answers the wanted locales, as () => user.locale',
		);
	}
}

/**
 * The run-time renderer: the files `maizzle build` wrote with
 * `@softistx/mail-i18n`, filled with the values of one send.
 *
 * ```ts
 * import type { MailEmails } from './generated/mail';
 *
 * const mails = createMailRenderer<MailEmails>({ dir: 'dist', getLanguage: () => user.locale });
 * await mailer.send({ to: user.email, ...mails.render('verify-email', { name, link }) });
 * ```
 *
 * Reads the manifest and every file once, here: a missing or broken build
 * **throws** when the renderer is created, not at the first send. A wrong
 * option is a `TypeError`.
 */
export function createMailRenderer<E extends MailEmailsOf<E> = AnyMailEmails>(
	options: MailRendererOptions,
): MailRenderer<E> {
	checkOptions(options);
	const built = builtOf(options);
	const manifest = readManifest(built);
	const fallback = options.fallbackLocale ?? manifest.fallbackLocale;
	if (!manifest.locales.includes(fallback)) {
		throw new TypeError(
			`createMailRenderer: fallbackLocale must be one of the build's locales, ${manifest.locales.join(', ')}`,
		);
	}
	const emails = new Map<string, Email>();
	for (const [name, entry] of Object.entries(manifest.emails)) {
		emails.set(name, readEmail(built, name, entry, manifest.locales));
	}
	const getLanguage = options.getLanguage;

	const renderer: MailRenderer = Object.freeze({
		emails: Object.freeze([...emails.keys()].sort()),
		locales: Object.freeze([...manifest.locales]),
		render(
			name: string,
			variables: MailVariables = {},
			renderOptions: RenderOptions = {},
		): Rendered {
			const email = emails.get(name);
			if (email === undefined) {
				throw new Error(
					`render: ${String(name)} is not an e-mail of the build — one of ${[...emails.keys()].sort().join(', ')}`,
				);
			}
			const locale =
				renderOptions.locale ??
				pickLocale(getLanguage?.(), manifest.locales, fallback);
			const parts = email.locales.get(locale);
			if (parts === undefined) {
				throw new Error(
					`render: the locale asked for is not one of the build's, ${manifest.locales.join(', ')}`,
				);
			}
			const values = checkVariables(name, email, locale, variables);
			return {
				subject: fill(parts.subject, values, (value) => value)
					.replace(LINE_BREAKS, ' ')
					.trim(),
				html: fill(parts.html, values, escapeHtml),
				text: fill(parts.text, values, (value) => value),
			};
		},
	});
	// The types only narrow what the same checks refuse at run time.
	return renderer as unknown as MailRenderer<E>;
}
