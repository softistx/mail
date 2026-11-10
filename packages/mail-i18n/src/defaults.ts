import {
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { type Entry, entryPath, type Layout } from './wrappers';

/**
 * The defaults a template gives with `placeholder(name, fallback)` travel from
 * the render to the manifest in one JSON file per e-mail and locale: a
 * parallel build renders in workers, and the manifest is written by the main
 * thread, so memory is not shared.
 */

/** Where a template leaves the defaults it gave `placeholder(name, fallback)`, for the manifest. */
export const DEFAULTS_DIR = '.maizzle/defaults';

const PLACEHOLDER = /\{\{\s*([a-z][a-zA-Z0-9]*)\s*\}\}/g;

const fileOf = (dir: string, entry: Entry, layout: Layout) =>
	`${join(dir, entryPath(entry, layout))}.json`;

/**
 * Clears what the last render of `path` (`en/verify-email`) left, and answers
 * what to call for each default the template gives.
 */
export function recordDefaults(
	dir: string,
	path: string,
): (name: string, fallback: string) => void {
	const file = `${join(dir, path)}.json`;
	rmSync(file, { force: true });
	const given: Record<string, string> = {};
	return (name, fallback) => {
		given[name] = fallback;
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, JSON.stringify(given));
	};
}

/** What the template of `entry` gave `placeholder(name, fallback)`, as [name, fallback] pairs; a corrupt file **throws**, naming itself. */
export function readDefaults(
	dir: string | undefined,
	entry: Entry,
	layout: Layout,
): [string, string][] {
	if (dir === undefined) return [];
	const file = fileOf(dir, entry, layout);
	if (!existsSync(file)) return [];
	let given: unknown;
	try {
		given = JSON.parse(readFileSync(file, 'utf8'));
	} catch (error) {
		throw new Error(
			`i18n: ${file} is not valid JSON — it is written while ${entry.email} renders in ${entry.locale}; delete .maizzle/defaults and build again`,
			{ cause: error },
		);
	}
	if (typeof given !== 'object' || given === null || Array.isArray(given)) {
		throw new Error(
			`i18n: ${file} does not hold an object of defaults — delete .maizzle/defaults and build again`,
		);
	}
	return Object.entries(given).filter(
		(pair): pair is [string, string] => typeof pair[1] === 'string',
	);
}

/**
 * A default never sits on a URL variable (the scheme of a link is the send's to
 * give): `defaults` per locale, checked against the URL variables of every
 * locale of the e-mail, so a variable that is a URL only in a later locale is
 * caught too. **Fails the build** otherwise.
 */
export function checkUrlDefaults(
	email: string,
	defaults: Readonly<Record<string, Readonly<Record<string, string>>>>,
	urlVariables: readonly string[],
): void {
	for (const [locale, names] of Object.entries(defaults)) {
		for (const name of Object.keys(names)) {
			if (urlVariables.includes(name)) {
				throw new Error(
					`i18n: ${locale}: ${email} gives {{ ${name} }} a default, but a URL attribute starts with it — the renderer checks the scheme of a value a send gives, never of a default; leave the fallback out`,
				);
			}
		}
	}
}

/**
 * A default is filled with the send's values, never with another default: one
 * that holds a placeholder of a defaulted variable (itself included) **fails
 * the build**, since the e-mail would go out with a literal `{{ name }}`.
 */
export function checkDefaults(
	email: string,
	locale: string,
	used: readonly (readonly [string, string])[],
): void {
	const defaulted = new Set(used.map(([name]) => name));
	for (const [name, text] of used) {
		for (const [, inner] of text.matchAll(PLACEHOLDER)) {
			if (defaulted.has(inner as string)) {
				throw new Error(
					`i18n: ${locale}: ${email} gives the default of {{ ${name} }} a placeholder {{ ${inner} }}, which has a default of its own — a default is filled with the values of the send only; pass a value the build knows`,
				);
			}
		}
	}
}
