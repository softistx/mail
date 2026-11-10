/**
 * The defaults of manifest format 2: per locale, the text a variable shows
 * when a send leaves it out. Read and applied here so `renderer.ts` keeps to
 * creating the renderer and filling an e-mail.
 */

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * An entry's `defaults` (format 2: locale, then variable, then text; absent
 * for a build without any) as maps, or `null` when it is not that shape.
 */
export function readDefaults(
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

/**
 * Gives each variable of the e-mail that a send left out its default, with
 * the send's own values filled into it by `fill`. A default never holds a
 * variable that is defaulted itself: the build refuses it. Answers the names
 * it filled, so the caller can check those that are URLs.
 */
export function fillDefaults(
	defaults: ReadonlyMap<string, string> | undefined,
	variables: ReadonlySet<string>,
	values: Map<string, string>,
	fill: (text: string) => string,
): string[] {
	const filled: string[] = [];
	for (const [key, fallback] of defaults ?? []) {
		if (variables.has(key) && !values.has(key)) {
			values.set(key, fill(fallback));
			filled.push(key);
		}
	}
	return filled;
}
