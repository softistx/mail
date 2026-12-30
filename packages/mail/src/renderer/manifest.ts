/**
 * Reading the manifest of a build and the e-mails it describes, their shape
 * checked: a broken build **throws**.
 */
import type { Built } from './source';

/** The manifest's name in the build's output folder, as `@softistx/mail-i18n` writes it. */
const MANIFEST_FILE = 'mail-manifest.json';

/**
 * The newest manifest format this renderer reads. It reads every format up
 * to this one: a build from any earlier `@softistx/mail-i18n` keeps working. A manifest without `formatVersion` is format 1, as
 * `@softistx/mail-i18n` 0.1 and 0.2 wrote it. Copied in
 * packages/mail-i18n/src/manifest.ts: change both.
 */
export const MANIFEST_FORMAT = 2;

/** One e-mail in one locale, read. */
export interface Parts {
	readonly subject: string;
	readonly html: string;
	readonly text: string;
}

export interface Email {
	readonly variables: ReadonlySet<string>;
	readonly urlVariables: ReadonlySet<string>;
	/** Per locale, the text a variable shows when a send leaves it out (format 2). */
	readonly defaults: ReadonlyMap<string, ReadonlyMap<string, string>>;
	readonly locales: ReadonlyMap<string, Parts>;
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringList = (value: unknown): value is string[] =>
	Array.isArray(value) && value.every((item) => typeof item === 'string');

/**
 * An entry's `defaults` (format 2: locale, then variable, then text; absent
 * for a build without any) as maps, or `null` when it is not that shape.
 */
function readDefaults(
	value: unknown,
	locales: readonly string[],
): Map<string, Map<string, string>> | null {
	const defaults = new Map<string, Map<string, string>>();
	if (value === undefined) return defaults;
	if (!isObject(value)) return null;
	for (const locale of locales) {
		const names = value[locale];
		if (names === undefined) continue;
		if (!isObject(names)) return null;
		const texts = new Map<string, string>();
		for (const [name, text] of Object.entries(names)) {
			if (typeof text !== 'string') return null;
			texts.set(name, text);
		}
		defaults.set(locale, texts);
	}
	return defaults;
}

/** The manifest, its shape checked: a broken one **throws**. */
export function readManifest(built: Built) {
	const file = built.name(MANIFEST_FILE);
	let manifest: unknown;
	try {
		manifest = JSON.parse(built.read(MANIFEST_FILE));
	} catch (error) {
		if (error instanceof SyntaxError) {
			throw new Error(`createMailRenderer: ${file} is not valid JSON`, {
				cause: error,
			});
		}
		throw error;
	}
	const notManifest = () =>
		new Error(
			`createMailRenderer: ${file} is not a manifest of @softistx/mail-i18n — build with its i18n() plugin`,
		);
	if (!isObject(manifest)) throw notManifest();
	// The format first, before any field it may change: a newer format is
	// refused as newer, whatever its shape. Absent: format 1, written before
	// the field was.
	const format = 'formatVersion' in manifest ? manifest.formatVersion : 1;
	if (
		typeof format !== 'number' ||
		!Number.isSafeInteger(format) ||
		format < 1
	) {
		throw notManifest();
	}
	if (format > MANIFEST_FORMAT) {
		throw new Error(
			`createMailRenderer: ${file} is manifest format ${format}, newer than this @softistx/mail reads (${MANIFEST_FORMAT}) — upgrade @softistx/mail`,
		);
	}
	if (
		!isStringList(manifest.locales) ||
		manifest.locales.length === 0 ||
		typeof manifest.fallbackLocale !== 'string' ||
		!isObject(manifest.emails)
	) {
		throw notManifest();
	}
	return {
		locales: manifest.locales,
		fallbackLocale: manifest.fallbackLocale,
		emails: manifest.emails,
	};
}

/** One e-mail of the manifest, with its files read in every locale. */
export function readEmail(
	built: Built,
	name: string,
	entry: unknown,
	locales: readonly string[],
): Email {
	const broken = () =>
		new Error(
			`createMailRenderer: ${MANIFEST_FILE} describes ${name} in a shape its format does not have — it was changed after the build; run maizzle build again`,
		);
	if (
		!isObject(entry) ||
		!isStringList(entry.variables) ||
		!isStringList(entry.urlVariables) ||
		!isObject(entry.subject) ||
		!isObject(entry.files)
	) {
		throw broken();
	}
	const defaults = readDefaults(entry.defaults, locales);
	if (defaults === null) throw broken();
	const parts = new Map<string, Parts>();
	for (const locale of locales) {
		const subject = entry.subject[locale];
		const files = entry.files[locale];
		if (
			typeof subject !== 'string' ||
			!isObject(files) ||
			typeof files.html !== 'string'
		) {
			throw broken();
		}
		if (typeof files.text !== 'string') {
			throw new Error(
				`createMailRenderer: ${name} has no text part in ${locale} — keep Maizzle's plaintext on, as @softistx/mail-config sets it`,
			);
		}
		parts.set(locale, {
			subject,
			html: built.read(files.html),
			text: built.read(files.text),
		});
	}
	return {
		variables: new Set(entry.variables),
		urlVariables: new Set(entry.urlVariables),
		defaults,
		locales: parts,
	};
}
