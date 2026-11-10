import { MailRefused } from './errors';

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
export function checkUrl(email: string, variable: string, value: string): void {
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
