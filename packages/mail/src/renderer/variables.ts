/**
 * The variables of one send, checked against what the e-mail declares, with
 * the defaults of manifest format 2 and the check on URL values.
 */
import { MailRefused } from '../errors';
import { fill } from './fill';
import { type Email, isObject } from './manifest';

/**
 * What a URL variable may hold: a scheme a mail client cannot run. Not
 * `cid:`: an inline image is named in the template, never by a value filled
 * at send time — a URL from outside would pick which attachment to show.
 */
const SAFE_URL = /^(?:https?:\/\/|mailto:)/i;

/** Whitespace, a control, a quote or a bracket: what no URL holds as is. */
const hasUnsafeUrlChar = (value: string) =>
	[...value].some((char) => {
		const code = char.codePointAt(0) ?? 0;
		return code < 0x21 || code === 0x7f || /[\s"'<>`]/.test(char);
	});

/**
 * A URL variable decides a link's scheme: its value must be an `http:`,
 * `https:` or `mailto:` URL, or this **throws** `MailRefused`.
 */
function checkUrl(email: string, variable: string, value: string): void {
	if (
		!SAFE_URL.test(value) ||
		hasUnsafeUrlChar(value) ||
		!URL.canParse(value)
	) {
		throw new MailRefused(
			`render: ${email}: ${variable} must be an http:, https: or mailto: URL`,
		);
	}
}

/**
 * Gives each variable of the e-mail that a send left out its default, with
 * the send's own values filled into it by `fill`. A default never holds a
 * variable that is defaulted itself: the build refuses it. Answers the names
 * it filled, so the caller can check those that are URLs.
 */
function fillDefaults(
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

/** Each variable of `email` as a string, checked against what it declares. */
export function checkVariables(
	name: string,
	email: Email,
	locale: string,
	variables: unknown,
): Map<string, string> {
	if (!isObject(variables)) {
		throw new TypeError(
			`render: the variables of ${name} must be an object, as { name: 'Ada' }`,
		);
	}
	const values = new Map<string, string>();
	for (const [key, value] of Object.entries(variables)) {
		// An own `undefined` is a variable left out, when it has a default.
		if (value === undefined && email.defaults.get(locale)?.has(key)) continue;
		if (!email.variables.has(key)) {
			throw new Error(
				`render: ${name} has no variable ${key} — it takes ${[...email.variables].join(', ') || 'none'}`,
			);
		}
		if (typeof value === 'number' && Number.isFinite(value)) {
			values.set(key, String(value));
		} else if (typeof value === 'string') {
			values.set(key, value);
		} else {
			throw new TypeError(
				`render: ${name}: ${key} must be a string or a finite number`,
			);
		}
	}
	const defaults = email.defaults.get(locale);
	for (const key of email.variables) {
		const fallback = defaults?.get(key);
		if (fallback !== undefined && !values.has(key)) {
			// A default may hold the e-mail's other variables; they are filled
			// once the others are known, below.
			continue;
		}
		const value = values.get(key);
		if (value === undefined) {
			throw new Error(`render: ${name} needs the variable ${key}`);
		}
		if (email.urlVariables.has(key)) checkUrl(name, key, value);
	}
	// A default may sit on a URL variable only in a manifest written by hand
	// (the build refuses it): its final value is checked like any other.
	for (const key of fillDefaults(defaults, email.variables, values, (text) =>
		fill(text, values, (value) => value),
	)) {
		if (email.urlVariables.has(key)) checkUrl(name, key, values.get(key) ?? '');
	}
	return values;
}
