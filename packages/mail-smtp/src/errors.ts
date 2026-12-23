/** How an SMTP failure is classified: a refusal of the message, or a failure of the server, the network or the wiring. */

import { MailFailure, MailRefused } from '@softistx/mail';

/**
 * What nodemailer answers once the server took the message: its id, and the
 * recipients it refused while accepting others — nodemailer resolves then.
 */
export interface SmtpSentInfo {
	readonly messageId?: string;
	readonly accepted?: readonly unknown[] | undefined;
	readonly rejected?: readonly unknown[] | undefined;
	/** One nodemailer error per refused recipient, with its `responseCode`. */
	readonly rejectedErrors?: readonly unknown[] | undefined;
}

interface SmtpError {
	readonly code?: unknown;
	readonly responseCode?: unknown;
	readonly command?: unknown;
	readonly message?: unknown;
	readonly rejectedErrors?: unknown;
}

const fieldsOf = (error: unknown): SmtpError =>
	typeof error === 'object' && error !== null ? (error as SmtpError) : {};

/**
 * Whether one nodemailer error is the server refusing **this message** for
 * good — a permanent `5xx` on a recipient or on the content (`552` for a
 * message too large) — rather
 * than the server, the network or the wiring failing. Two `5xx` are
 * failures: authentication (`530`–`539`), and a sender refused at
 * `MAIL FROM` — the next message would be refused the same way.
 *
 * An `EENVELOPE` of command `API` is nodemailer refusing an address of the
 * message before talking to the server (nodemailer 11 reads an address only
 * when all of it is one): a refusal too, sending it again fails again.
 */
function isPermanentRefusal(error: unknown): boolean {
	const { code, responseCode, command } = fieldsOf(error);
	if (code === 'EENVELOPE' && command === 'API') return true;
	return (
		(code === 'EENVELOPE' || code === 'EMESSAGE') &&
		command !== 'MAIL FROM' &&
		typeof responseCode === 'number' &&
		responseCode >= 500 &&
		responseCode < 600 &&
		(responseCode < 530 || responseCode > 539)
	);
}

/** The non-secret `transportCode` of an SMTP error: `SMTP_<reply code>`, else nodemailer's own error code (`ECONNECTION`, `EAUTH`…). */
function transportCodeOf(error: unknown): string | undefined {
	const { code, responseCode } = fieldsOf(error);
	if (typeof responseCode === 'number' && Number.isInteger(responseCode)) {
		return `SMTP_${responseCode}`;
	}
	return typeof code === 'string' ? code : undefined;
}

/** `{ cause, transportCode }`, leaving `transportCode` out when the error has none. */
export function causeOf(error: unknown): {
	cause: unknown;
	transportCode?: string;
} {
	const transportCode = transportCodeOf(error);
	return transportCode === undefined
		? { cause: error }
		: { cause: error, transportCode };
}

/**
 * Whether a rejected send is a refusal of the message. When every recipient
 * was refused, nodemailer's error carries the code of the **last** one only:
 * each refusal is read instead, and it is a refusal only if every one is.
 */
export function isRefusal(error: unknown): boolean {
	const { rejectedErrors } = fieldsOf(error);
	if (Array.isArray(rejectedErrors) && rejectedErrors.length > 0) {
		return rejectedErrors.every(isPermanentRefusal);
	}
	return isPermanentRefusal(error);
}

/**
 * Throws when nodemailer resolved with some recipients refused: the server
 * took the message for the others, so it may already have reached them.
 */
export function throwOnPartialRejection(info: SmtpSentInfo): void {
	const errors = Array.isArray(info.rejectedErrors) ? info.rejectedErrors : [];
	const rejected = Array.isArray(info.rejected) ? info.rejected : [];
	const refusedCount = Math.max(errors.length, rejected.length);
	if (refusedCount === 0) return;
	const accepted = Array.isArray(info.accepted) ? info.accepted.length : 0;
	const counted = `${refusedCount} of ${refusedCount + accepted} recipients`;
	const cause =
		errors[0] ??
		Object.assign(new Error('the SMTP server refused some recipients'), {
			rejected,
		});
	if (errors.length > 0 && errors.every(isPermanentRefusal)) {
		throw new MailRefused(
			`send: the SMTP server refused ${counted}, and may have delivered to the others`,
			causeOf(cause),
		);
	}
	throw new MailFailure(
		`send: the SMTP server could not take ${counted}, and may have delivered to the others`,
		causeOf(cause),
	);
}
