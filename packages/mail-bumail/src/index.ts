/**
 * `@softistx/mail-bumail` — a bumail transport for `@softistx/mail`, over
 * `fetch`, with no SDK: it calls the `sendEmail` GraphQL mutation of a bumail
 * sending platform with a service key.
 *
 * ```ts
 * import { createBumailMailer } from '@softistx/mail-bumail';
 *
 * const mailer = createBumailMailer({
 *   url: 'https://mail.acme.test/graphql',
 *   key: process.env.BUMAIL_KEY ?? '',
 *   from: { name: 'Acme', address: 'noreply@acme.test' },
 * });
 * ```
 *
 * **A failure throws** the `MailFailure` or `MailRefused` of the
 * `@softistx/mail` peer. What bumail answered is the `cause`: a plain `Error`
 * with `status`, the `SEND_*` (or `INVALID`) `code` of the GraphQL error,
 * `retryAfterMs` when it said when to retry, and its `detail`. Only a rate
 * limit (`SEND_RATE_LIMITED`, or a bare HTTP `429`) also puts `retryAfterMs`
 * on the `MailFailure` itself, where `withRetry` reads it; a quota
 * (`SEND_QUOTA_EXCEEDED`) keeps it in `cause` alone, since its wait can be
 * hours. Nothing is retried here.
 *
 * A message's `idempotencyKey` is sent as `sendEmail`'s own `idempotencyKey`
 * (bumail keeps it 24 hours). `scheduledAt` is refused: bumail does not
 * schedule. `tags` have no field in `sendEmail` and are ignored. An
 * attachment with a `contentId` (an inline image) is refused: `sendEmail`
 * has no field for it.
 *
 * There is no `sendBatch` on the mailer: `sendBatch(mailer, messages)` from
 * `@softistx/mail` sends each message in turn over `send`, which is what
 * bumail's one-message mutation takes.
 */

import {
	type Address,
	checkMessage,
	type Mailer,
	MailFailure,
	type MailMessage,
	MailRefused,
	type SentMail,
} from '@softistx/mail';

/** What `createBumailMailer` takes. */
export interface BumailMailerOptions {
	/** The URL of bumail's GraphQL endpoint, as `https://mail.acme.test/graphql`. */
	readonly url: string;
	/** The service key, `bumail_…`, with the `mail:send` scope. */
	readonly key: string;
	/** The sender of a message that names none. Without it, such a message is refused. */
	readonly from?: Address;
	/** Default the global `fetch`. For a proxy, or a test. */
	readonly fetch?: (url: string, init: RequestInit) => Promise<Response>;
	/** How long a send may take before it fails. Default `30000`. */
	readonly timeoutMs?: number;
}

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
const REFUSED_CODES: ReadonlySet<string> = new Set([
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
const KEY_REFUSED_CODES: ReadonlySet<string> = new Set([
	'UNAUTHENTICATED',
	'FORBIDDEN',
	'SEND_SCOPE_REQUIRED',
]);

/** The mutation. The message travels as a variable, never spliced into the document. */
const MUTATION =
	'mutation SendEmail($input: SendEmailInput!) { sendEmail(input: $input) { id messageId status suppressed replayed } }';

/** The largest delay a timer takes, 2³¹ − 1 ms — about 24.8 days. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * An address as `sendEmail` reads it: bare, or `"name" <address>` — the name
 * a quoted string, so a comma or an angle bracket in it names no one else.
 */
export function formatAddress(address: Address): string {
	if (typeof address === 'string') return address;
	const name = address.name.replace(/[\\"]/g, (char) => `\\${char}`);
	return `"${name}" <${address.address}>`;
}

/** `bytes` as base64, with no Node built-in, read in slices so a large file never spreads more arguments than a call takes. */
function base64Of(bytes: Uint8Array): string {
	let binary = '';
	for (let start = 0; start < bytes.length; start += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
	}
	return btoa(binary);
}

/** `SendEmailInput` for `message`. */
function inputOf(message: MailMessage, sender: Address) {
	const to = Array.isArray(message.to) ? message.to : [message.to];
	return {
		from: formatAddress(sender),
		to: to.map(formatAddress),
		subject: message.subject,
		html: message.html,
		text: message.text,
		...(message.replyTo === undefined
			? {}
			: { replyTo: formatAddress(message.replyTo) }),
		...(message.headers === undefined ||
		Object.keys(message.headers).length === 0
			? {}
			: {
					headers: Object.entries(message.headers).map(([name, value]) => ({
						name,
						value,
					})),
				}),
		...(message.attachments === undefined || message.attachments.length === 0
			? {}
			: {
					attachments: message.attachments.map((attachment) => ({
						filename: attachment.filename,
						contentType: attachment.contentType,
						contentBase64: base64Of(attachment.content),
					})),
				}),
		...(message.idempotencyKey === undefined
			? {}
			: { idempotencyKey: message.idempotencyKey }),
	};
}

function bumailAnswer(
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
 * Settles with `work`, or rejects with the signal's reason once it aborts —
 * so the timeout holds even with an injected `fetch` that ignores the signal.
 */
function beforeAbort<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const abort = () => reject(signal.reason);
		if (signal.aborted) return abort();
		signal.addEventListener('abort', abort, { once: true });
		work.then(
			(value) => {
				signal.removeEventListener('abort', abort);
				resolve(value);
			},
			(error: unknown) => {
				signal.removeEventListener('abort', abort);
				reject(error);
			},
		);
	});
}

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

function checkOptions(options: BumailMailerOptions): void {
	if (typeof options !== 'object' || options === null) {
		throw new TypeError(
			'createBumailMailer: options must be an object, as { url, key }',
		);
	}
	if (
		typeof options.url !== 'string' ||
		!/^https?:\/\/[^/]/.test(options.url)
	) {
		throw new TypeError(
			'createBumailMailer: url must be the http: or https: URL of the GraphQL endpoint',
		);
	}
	if (typeof options.key !== 'string' || options.key.trim() === '') {
		throw new TypeError(
			'createBumailMailer: key must be a bumail service key — is the environment variable set?',
		);
	}
	if (/\s/.test(options.key)) {
		// A key read from a file often keeps its final line break; `fetch`
		// would then refuse the header at every send, as an outage.
		throw new TypeError(
			'createBumailMailer: key holds whitespace — trim the value it was read from',
		);
	}
	if (options.fetch !== undefined && typeof options.fetch !== 'function') {
		throw new TypeError('createBumailMailer: fetch must be a function');
	}
	if (
		options.timeoutMs !== undefined &&
		!(Number.isInteger(options.timeoutMs) && options.timeoutMs > 0)
	) {
		throw new TypeError(
			'createBumailMailer: timeoutMs must be a positive integer',
		);
	}
	if (options.timeoutMs !== undefined && options.timeoutMs > MAX_TIMEOUT_MS) {
		throw new TypeError(
			`createBumailMailer: timeoutMs must be at most ${MAX_TIMEOUT_MS} — a longer timer fires at once`,
		);
	}
	if (options.from !== undefined) {
		try {
			checkMessage({ to: options.from, subject: '', html: '', text: '' });
		} catch {
			throw new TypeError(
				'createBumailMailer: from must be an e-mail address, as noreply@example.com or { name, address }',
			);
		}
	}
}

/**
 * A refused service key or account (a 401, `UNAUTHENTICATED`, `FORBIDDEN`, or
 * a key without the send scope): no retry can succeed, so it is a
 * `MailRefused`. The configuration is at fault, not the message.
 */
function keyRejected(cause: BumailAnswer): MailRefused {
	return new MailRefused(
		`send: bumail refused the service key or its account (${cause.code ?? cause.status}); it is wrong, issued for another deployment, revoked, or its account is disabled, and retrying will not help`,
		{ cause },
	);
}

/** A `MailFailure` that also carries the delay bumail asked for, where `withRetry` reads it. */
function failure(
	message: string,
	cause: unknown,
	retryAfterMs: number | null,
): MailFailure {
	const error = new MailFailure(message, { cause });
	return retryAfterMs === null ? error : Object.assign(error, { retryAfterMs });
}

/** What `send` checks before any request: the refusals the message itself earns. Answers the sender. */
function senderOf(
	message: MailMessage,
	fallback: Address | undefined,
): Address {
	checkMessage(message);
	if (message.scheduledAt !== undefined) {
		throw new MailRefused(
			'send: scheduledAt is not supported — bumail sends at once and does not schedule; send the message when it is due',
		);
	}
	if (
		message.attachments?.some(
			(attachment) => attachment.contentId !== undefined,
		)
	) {
		throw new MailRefused(
			"send: an inline image (an attachment's contentId) is not supported — bumail's sendEmail has no field for it; link the image by URL instead",
		);
	}
	const sender = message.from ?? fallback;
	if (sender === undefined) {
		throw new MailRefused(
			'send: from is missing — give the message a from, or createBumailMailer a default one',
		);
	}
	return sender;
}

/** The HTTP request of one message. */
function buildRequest(
	options: BumailMailerOptions,
	message: MailMessage,
	sender: Address,
	signal: AbortSignal,
): RequestInit {
	return {
		method: 'POST',
		headers: {
			authorization: `Bearer ${options.key}`,
			'content-type': 'application/json',
			accept: 'application/json',
		},
		body: JSON.stringify({
			query: MUTATION,
			variables: { input: inputOf(message, sender) },
		}),
		signal,
	};
}

/**
 * Turns bumail's answer into a {@link SentMail}, or throws what it means. Only
 * a rate limit (`SEND_RATE_LIMITED`, or a bare HTTP 429) puts `retryAfterMs`
 * on the `MailFailure`, where `withRetry` sleeps on it; any other code keeps
 * it in `cause` (a quota's `retryAfter` can be hours away).
 */
function classifyAnswer(response: Response, body: unknown): SentMail {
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
			});
		}
		throw failure(
			`send: bumail could not take the message${code === null ? '' : ` (${code})`}`,
			cause,
			code === 'SEND_RATE_LIMITED' ? retryAfterMs : null,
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
			});
		}
		throw failure(
			'send: bumail could not take the message',
			cause,
			response.status === 429 ? retryAfterMs : null,
		);
	}

	const result = record(record(fields.data).sendEmail);
	const id = text(result.id);
	if (id === null) {
		throw new MailFailure(
			"send: bumail's answer holds no send id — nothing is known to have been sent",
			{ cause: bumailAnswer(response.status, null, null, null) },
		);
	}
	if (result.status === 'REFUSED') {
		throw new MailRefused('send: bumail refused the message (REFUSED)', {
			cause: bumailAnswer(response.status, 'SEND_REFUSED', null, null),
		});
	}
	return { messageId: id };
}

/** Creates a {@link Mailer} that sends each message through bumail's `sendEmail` mutation. */
export function createBumailMailer(options: BumailMailerOptions): Mailer {
	checkOptions(options);
	const post =
		options.fetch ??
		((url: string, init: RequestInit) => globalThis.fetch(url, init));
	const timeoutMs = options.timeoutMs ?? 30_000;

	return {
		async send(message: MailMessage): Promise<SentMail> {
			const sender = senderOf(message, options.from);
			const signal = AbortSignal.timeout(timeoutMs);
			let response: Response;
			try {
				response = await beforeAbort(
					post(options.url, buildRequest(options, message, sender, signal)),
					signal,
				);
			} catch (error) {
				if (error instanceof DOMException && error.name === 'TimeoutError') {
					throw new MailFailure(
						`send: bumail did not answer within ${timeoutMs} ms`,
						{ cause: error },
					);
				}
				throw new MailFailure('send: bumail could not be reached', {
					cause: error,
				});
			}
			const body = await beforeAbort(response.json(), signal).then(
				(value: unknown) => value,
				() => null,
			);
			return classifyAnswer(response, body);
		},
	};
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

/** What `probeKey` takes: where bumail is and the key to prove. */
export interface ProbeKeyOptions {
	/** The URL of bumail's GraphQL endpoint, as for `createBumailMailer`. */
	readonly url: string;
	/** The service key to prove. */
	readonly key: string;
	/** Default the global `fetch`. For a proxy, or a test. */
	readonly fetch?: BumailMailerOptions['fetch'];
	/** How long the probe may take before bumail counts as unreachable. Default `10000`. */
	readonly timeoutMs?: number;
}

/**
 * What `probeKey` resolves to. It holds a status and bumail's `code`, never a
 * message, a cause or the key, so it can be logged as is.
 *
 * - `valid`: bumail read the key and refused the probe message itself, as it
 *   does for the probe's sender (`SEND_DOMAIN_FORBIDDEN`). A refusal with no
 *   bumail code (a proxy's 413) is `unreachable`.
 * - `rejected`: the key or its account is refused (a 401, `UNAUTHENTICATED`,
 *   `FORBIDDEN`, `SEND_SCOPE_REQUIRED`). Refuse to boot.
 * - `scope`: the key works but its sending domain is not ready
 *   (`SEND_DOMAIN_UNVERIFIED`, `SEND_DKIM_MISSING`). Warn, and fix the domain.
 * - `unreachable`: bumail did not answer, or answered with an outage, a rate
 *   limit, a quota or a suspension. Warn only: the key is not known to be wrong.
 */
export type ProbeKeyResult =
	| { readonly status: 'valid'; readonly code?: string }
	| { readonly status: 'rejected'; readonly code?: string }
	| { readonly status: 'scope'; readonly code?: string }
	| { readonly status: 'unreachable'; readonly code?: string };

/** The codes that say the key works but the sending domain is not ready. */
const SCOPE_CODES: ReadonlySet<string> = new Set([
	'SEND_DOMAIN_UNVERIFIED',
	'SEND_DKIM_MISSING',
]);

/**
 * Proves a service key against bumail without delivering anything: it sends
 * one message from `invalid.example`, a domain bumail never lets a key use, so
 * a good key is refused for the message and a bad one for itself. Resolves, it
 * does not throw for an answer; a bad option is a `TypeError`, as for
 * `createBumailMailer`.
 *
 * ```ts
 * const probe = await probeKey({ url, key });
 * if (probe.status === 'rejected') throw new Error(`bumail key refused (${probe.code})`);
 * if (probe.status !== 'valid') console.warn('bumail key not proven:', probe);
 * ```
 */
export async function probeKey(
	options: ProbeKeyOptions,
): Promise<ProbeKeyResult> {
	const mailer = createBumailMailer({
		url: options?.url,
		key: options?.key,
		from: 'probe@invalid.example',
		timeoutMs: options?.timeoutMs ?? 10_000,
		...(options?.fetch === undefined ? {} : { fetch: options.fetch }),
	});
	try {
		await mailer.send({
			to: 'probe@invalid.example',
			subject: 'Key probe',
			text: 'Key probe.',
			html: '<p>Key probe.</p>',
		});
		return { status: 'valid' };
	} catch (error) {
		const answer = answerOf(error);
		const code = answer?.code ?? undefined;
		const withCode = code === undefined ? {} : { code };
		if (error instanceof MailRefused) {
			if (
				answer !== undefined &&
				(answer.status === 401 ||
					(code !== undefined && KEY_REFUSED_CODES.has(code)))
			) {
				return { status: 'rejected', ...withCode };
			}
			if (code !== undefined && SCOPE_CODES.has(code)) {
				return { status: 'scope', ...withCode };
			}
			// Only bumail's own refusal of the probe message proves the key was
			// read; a refusal with no code (a 413 from a proxy) proves nothing.
			if (code !== undefined && REFUSED_CODES.has(code)) {
				return { status: 'valid', ...withCode };
			}
		}
		// A MailFailure (an outage, a rate limit, a quota, a suspension), or a
		// refusal bumail gave no code for: the key is not known to be wrong.
		return { status: 'unreachable', ...withCode };
	}
}
