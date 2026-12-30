/** Filling the placeholders of a built file, and escaping what goes into HTML. */

/**
 * `{{ name }}` — what `@softistx/mail-i18n`'s `placeholder('name')` writes. A
 * copy of `PLACEHOLDER` in `packages/mail-i18n/src/manifest.ts`, as is the
 * manifest's shape below: change both, or a declared variable goes unfilled.
 */
const PLACEHOLDER = /\{\{\s*([a-z][a-zA-Z0-9]*)\s*\}\}/g;

/** A line break a header would split on: each run becomes one space. */
export const LINE_BREAKS = /[\r\n\v\f\u0085\u2028\u2029]+/g;

const HTML_ESCAPES: Readonly<Record<string, string>> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;',
};

export const escapeHtml = (value: string) =>
	value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

/** `source` with each placeholder replaced, in one pass: a value is never read again. */
export const fill = (
	source: string,
	values: ReadonlyMap<string, string>,
	write: (value: string) => string,
) =>
	source.replace(PLACEHOLDER, (mark, key: string) => {
		const value = values.get(key);
		return value === undefined ? mark : write(value);
	});
