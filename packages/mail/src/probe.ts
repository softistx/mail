import { MailFailure, MailRefused } from './errors';
import type { Address, Mailer, MailMessage } from './types';

/** What {@link probeMailer} needs: where to send, and optionally from whom. */
export interface ProbeMailerOptions {
	/** Who receives the test message. */
	readonly to: Address;
	/** The sender; omit it to use the transport's default sender. */
	readonly from?: Address;
	/**
	 * Names the probe, so running it again delivers once on a transport that
	 * deduplicates. Omit it and every probe sends a new message.
	 */
	readonly idempotencyKey?: string;
}

/**
 * What {@link probeMailer} resolves to. It holds a code, a delay and the
 * transport's message id, **never** an error message, a cause, a credential or
 * a URL, so it can be printed or logged as is.
 */
export type ProbeMailerResult =
	| { readonly ok: true; readonly messageId: string | null }
	/** The message was refused: a wrong key, a sender the provider does not know, a malformed message. Sending it again unchanged fails again. */
	| {
			readonly ok: false;
			readonly kind: 'refused';
			readonly code: MailRefused['code'];
			/** The transport's own code, when the error's cause carries one (bumail's `SEND_DOMAIN_UNVERIFIED`), otherwise absent. */
			readonly transportCode?: string;
	  }
	/** The hand-over failed: an outage, a timeout, a rate limit. `retryAfterMs` is the wait the provider asked for, or `null`. */
	| {
			readonly ok: false;
			readonly kind: 'failed';
			readonly code: MailFailure['code'];
			readonly retryAfterMs: number | null;
			/** The transport's own code, when the error's cause carries one, otherwise absent. */
			readonly transportCode?: string;
	  };

/** The fixed test message: it holds no variable and no link. */
const PROBE_SUBJECT = 'Mail transport test';
const PROBE_TEXT =
	'This message was sent to check that the mail transport works. Nothing is needed from you.';
const PROBE_HTML = `<p>${PROBE_TEXT}</p>`;

/** The wait a transport attached to a failure (bumail's rate limit), or `null`. */
function retryAfterOf(error: MailFailure): number | null {
	const wait = (error as { readonly retryAfterMs?: unknown }).retryAfterMs;
	return typeof wait === 'number' && Number.isFinite(wait) && wait >= 0
		? wait
		: null;
}

/**
 * The transport's own code on the error's `cause` (a bumail `SEND_*` code),
 * kept only when it is an upper-case identifier: a code, never free text that
 * could quote an address or a key.
 */
function transportCodeOf(error: Error): { readonly transportCode?: string } {
	const cause: unknown = error.cause;
	const code =
		typeof cause === 'object' && cause !== null
			? (cause as { readonly code?: unknown }).code
			: undefined;
	return typeof code === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(code)
		? { transportCode: code }
		: {};
}

/**
 * Sends one short, fixed test message through `mailer` and resolves to a
 * result instead of throwing, so a `mail:probe` script can print it and exit.
 *
 * A {@link MailRefused} resolves to `{ ok: false, kind: 'refused' }` and a
 * {@link MailFailure} to `{ ok: false, kind: 'failed' }`. **Any other error is
 * rethrown**: it is a bug, not a transport's answer. The result never holds
 * an error's message or cause, so no key, address or URL reaches it.
 *
 * ```ts
 * const result = await probeMailer(mailer, { to: 'ops@example.com' });
 * console.log(result);
 * process.exit(result.ok ? 0 : 1);
 * ```
 */
export async function probeMailer(
	mailer: Mailer,
	options: ProbeMailerOptions,
): Promise<ProbeMailerResult> {
	const message: MailMessage = {
		to: options.to,
		subject: PROBE_SUBJECT,
		html: PROBE_HTML,
		text: PROBE_TEXT,
		...(options.from === undefined ? {} : { from: options.from }),
		...(options.idempotencyKey === undefined
			? {}
			: { idempotencyKey: options.idempotencyKey }),
	};
	try {
		const sent = await mailer.send(message);
		return { ok: true, messageId: sent.messageId };
	} catch (error) {
		if (error instanceof MailRefused) {
			return {
				ok: false,
				kind: 'refused',
				code: error.code,
				...transportCodeOf(error),
			};
		}
		if (error instanceof MailFailure) {
			return {
				ok: false,
				kind: 'failed',
				code: error.code,
				retryAfterMs: retryAfterOf(error),
				...transportCodeOf(error),
			};
		}
		throw error;
	}
}
