/**
 * A `{{ name }}` placeholder of `@softistx/mail-i18n`, as the renderer finds
 * one: copied from packages/mail/src/renderer/fill.ts (PLACEHOLDER), change them
 * together. The one definition in this package: `ui()`'s brand checks and the
 * components (`components/ui.ts`, `optional.vue`) all read it from here, so
 * this file ships beside `components/` (see `files` in package.json).
 */

/** A placeholder anywhere in a text. */
export const PLACEHOLDER = /\{\{\s*[a-z][a-zA-Z0-9]*\s*\}\}/;

/** One whole placeholder, and nothing around it; group 1 is its name. */
export const WHOLE_PLACEHOLDER = /^\{\{\s*([a-z][a-zA-Z0-9]*)\s*\}\}$/;

/** Whether `value` holds a placeholder, filled only when the e-mail is sent. */
export const hasPlaceholder = (value: string): boolean =>
	PLACEHOLDER.test(value);

/** The name in `value` when it is one whole placeholder, else `null`. */
export const wholePlaceholderName = (value: string): string | null =>
	WHOLE_PLACEHOLDER.exec(value)?.[1] ?? null;

/** Whether `value` is one whole placeholder. */
export const isWholePlaceholder = (value: unknown): value is string =>
	typeof value === 'string' && WHOLE_PLACEHOLDER.test(value);
