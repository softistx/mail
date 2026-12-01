/** What bumail answered: the shapes, the code sets and the reader of an error's `cause`. */

/**
 * The `SEND_*` codes (and `INVALID`) `sendEmail` refuses with, in the order
 * it checks them, plus `TENANT_SUSPENDED`. Every one reaches the `cause` of
 * the error `send` throws as its `code`. `UNAUTHENTICATED` and `FORBIDDEN`
 * (a rejected key or account) are not in the union: they come through as a
 * plain string, as does any future code, which is a `MailFailure` unless it
 * is one of the refusals below, never a guess.
 */
export type BumailErrorCode =
	| 'SEND_SCOPE_REQUIRED'
	| 'INVALID'
	| 'SEND_HEADER_FORBIDDEN'
	| 'SEND_TOO_LARGE'
	| 'SEND_RATE_LIMITED'
	| 'TENANT_SUSPENDED'
	| 'SEND_DOMAIN_FORBIDDEN'
	| 'SEND_DOMAIN_UNVERIFIED'
	| 'SEND_DKIM_MISSING'
	| 'SEND_IDEMPOTENCY_CONFLICT'
	| 'SEND_RECIPIENTS_SUPPRESSED'
	| 'SEND_QUOTA_EXCEEDED'
	| 'SEND_REFUSED'
	| 'SEND_UNAVAILABLE';

/** The `cause` of every error `send` throws for an answer bumail gave. */
export type BumailAnswer = Error & {
	/** The HTTP status. */
	readonly status: number;
	/** `extensions.code` of the first GraphQL error, or `null`. */
	readonly code: string | null;
	/** How long bumail said to wait, in milliseconds, or `null`. */
	readonly retryAfterMs: number | null;
	/** bumail's own message. It may quote an address, so it is not in the error's message. */
	readonly detail: string | null;
};

/**
 * The codes that mean the message itself cannot go as it is: sending it
 * again unchanged fails again. A rejected key or account is refused apart
 * (`KEY_REFUSED_CODES`). The others are about the moment (rate limit, quota,
 * suspension, an outage) and are a `MailFailure`.
 */
export const REFUSED_CODES: ReadonlySet<string> = new Set([
	'INVALID',
	'SEND_HEADER_FORBIDDEN',
	'SEND_TOO_LARGE',
	'SEND_DOMAIN_FORBIDDEN',
	'SEND_DOMAIN_UNVERIFIED',
	'SEND_DKIM_MISSING',
	'SEND_IDEMPOTENCY_CONFLICT',
	'SEND_RECIPIENTS_SUPPRESSED',
	'SEND_REFUSED',
]);

/**
 * The codes that mean the service key or its account is refused: no retry can
 * succeed. A 401 is refused whatever its body; a 403 with no GraphQL error is
 * still a `MailFailure`, since only the API's own answer says why.
 */
export const KEY_REFUSED_CODES: ReadonlySet<string> = new Set([
	'UNAUTHENTICATED',
	'FORBIDDEN',
	'SEND_SCOPE_REQUIRED',
]);

export function bumailAnswer(
	status: number,
	code: string | null,
	retryAfterMs: number | null,
	detail: string | null,
): BumailAnswer {
	return Object.assign(
		new Error(`bumail answered ${status}${code === null ? '' : ` ${code}`}`),
		{ status, code, retryAfterMs, detail },
	);
}

/**
 * What bumail answered, read off an error `send` threw: the {@link BumailAnswer}
 * in its `cause`, or `undefined` when the error holds none (a network failure,
 * a timeout, a message refused before any request, anything that is not an
 * error). Use it to log or print bumail's `code` and `status` without reading
 * `error.cause` by hand.
 *
 * ```ts
 * try {
 *   await mailer.send(message);
 * } catch (error) {
 *   console.error(answerOf(error)?.code ?? 'no answer');
 * }
 * ```
 */
export function answerOf(error: unknown): BumailAnswer | undefined {
	if (!(error instanceof Error)) return undefined;
	const cause: unknown = error.cause;
	if (!(cause instanceof Error)) return undefined;
	const fields = cause as Partial<Record<keyof BumailAnswer, unknown>>;
	const nullable = (value: unknown, type: string) =>
		value === null || typeof value === type;
	return typeof fields.status === 'number' &&
		nullable(fields.code, 'string') &&
		nullable(fields.retryAfterMs, 'number') &&
		nullable(fields.detail, 'string')
		? (cause as BumailAnswer)
		: undefined;
}
