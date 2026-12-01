/** How bumail's answer is classified: what it means, as the error `send` throws. */

import {
	MAIL_TRANSPORT_CODE_PATTERN,
	MailFailure,
	MailRefused,
	type SentMail,
} from '@softistx/mail';
import {
	type BumailAnswer,
	bumailAnswer,
	KEY_REFUSED_CODES,
	REFUSED_CODES,
} from './answer';

const text = (value: unknown) =>
	typeof value === 'string' && value !== '' ? value : null;

const record = (value: unknown): Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};

/**
 * A `Retry-After` header: delay-seconds, or an HTTP date. In milliseconds, or
 * `null` when it is neither.
 */
function retryAfterHeader(value: string | null): number | null {
	if (value === null) return null;
	const trimmed = value.trim();
	if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000;
	const date = Date.parse(trimmed);
	return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

/** `extensions.retryAfter`, in seconds, as bumail writes it. */
function retryAfterExtension(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0
		? Math.ceil(value * 1000)
		: null;
}

/**
 * A refused service key or account (a 401, `UNAUTHENTICATED`, `FORBIDDEN`, or
 * a key without the send scope): no retry can succeed, so it is a
 * `MailRefused`. The configuration is at fault, not the message.
 */
function keyRejected(cause: BumailAnswer): MailRefused {
	return new MailRefused(
		`send: bumail refused the service key or its account (${cause.code ?? cause.status}); it is wrong, issued for another deployment, revoked, or its account is disabled, and retrying will not help`,
		{ cause, transportCode: transportCodeOf(cause.code, cause.status) },
	);
}

/**
 * bumail's error code when it sent a usable one, else `GRAPHQL_ERROR` for a
 * GraphQL error answered at HTTP 2xx, else `HTTP_<status>`: the non-secret
 * `transportCode` of an error.
 */
function transportCodeOf(code: string | null, status: number): string {
	if (code !== null && MAIL_TRANSPORT_CODE_PATTERN.test(code)) return code;
	return status >= 200 && status < 300 ? 'GRAPHQL_ERROR' : `HTTP_${status}`;
}

/** A `MailFailure` that also carries the delay bumail asked for, where `withRetry` reads it. */
function failure(
	message: string,
	cause: unknown,
	retryAfterMs: number | null,
	transportCode?: string,
): MailFailure {
	const error = new MailFailure(message, {
		cause,
		...(transportCode === undefined ? {} : { transportCode }),
	});
	return retryAfterMs === null ? error : Object.assign(error, { retryAfterMs });
}

/**
 * Turns bumail's answer into a {@link SentMail}, or throws what it means. Only
 * a rate limit (`SEND_RATE_LIMITED`, or a bare HTTP 429) puts `retryAfterMs`
 * on the `MailFailure`, where `withRetry` sleeps on it; any other code keeps
 * it in `cause` (a quota's `retryAfter` can be hours away).
 */
export function classifyAnswer(response: Response, body: unknown): SentMail {
	const fields = record(body);
	const errors = Array.isArray(fields.errors) ? fields.errors : [];
	const first = record(errors[0]);
	const extensions = record(first.extensions);
	const code = text(extensions.code);
	const retryAfterMs =
		retryAfterExtension(extensions.retryAfter) ??
		retryAfterHeader(response.headers.get('retry-after'));

	if (errors.length > 0) {
		const cause = bumailAnswer(
			response.status,
			code,
			retryAfterMs,
			text(first.message),
		);
		if (
			response.status === 401 ||
			(code !== null && KEY_REFUSED_CODES.has(code))
		) {
			throw keyRejected(cause);
		}
		if (code !== null && REFUSED_CODES.has(code)) {
			throw new MailRefused(`send: bumail refused the message (${code})`, {
				cause,
				transportCode: transportCodeOf(code, response.status),
			});
		}
		throw failure(
			`send: bumail could not take the message${code === null ? '' : ` (${code})`}`,
			cause,
			code === 'SEND_RATE_LIMITED' ? retryAfterMs : null,
			transportCodeOf(code, response.status),
		);
	}
	if (!response.ok) {
		// No GraphQL error: the HTTP layer answered — a 413 from the body
		// limit (a message too large), a 429 from a proxy, a 5xx.
		const cause = bumailAnswer(response.status, null, retryAfterMs, null);
		if (response.status === 401) throw keyRejected(cause);
		if (response.status === 413) {
			throw new MailRefused('send: bumail refused the message (too large)', {
				cause,
				transportCode: 'HTTP_413',
			});
		}
		throw failure(
			'send: bumail could not take the message',
			cause,
			response.status === 429 ? retryAfterMs : null,
			transportCodeOf(null, response.status),
		);
	}

	const result = record(record(fields.data).sendEmail);
	const id = text(result.id);
	if (id === null) {
		throw new MailFailure(
			"send: bumail's answer holds no send id — nothing is known to have been sent",
			{
				cause: bumailAnswer(response.status, null, null, null),
				transportCode: 'NO_SEND_ID',
			},
		);
	}
	if (result.status === 'REFUSED') {
		throw new MailRefused('send: bumail refused the message (REFUSED)', {
			cause: bumailAnswer(response.status, 'SEND_REFUSED', null, null),
			transportCode: 'SEND_REFUSED',
		});
	}
	return { messageId: id };
}
