/**
 * `@softistx/mail-bumail/webhooks` — verifies a bumail webhook and answers a
 * neutral `@softistx/mail` {@link MailEvent}: what happened to a message after
 * `send` handed it over. The inbound event, a message bumail received, is
 * read as an {@link InboundEmail}.
 *
 * ```ts
 * import { createBumailWebhook } from '@softistx/mail-bumail/webhooks';
 *
 * const webhook = createBumailWebhook({ secret: process.env.BUMAIL_WEBHOOK_SECRET ?? '' });
 *
 * export default {
 *   async fetch(request: Request): Promise<Response> {
 *     const event = await webhook.verify(request); // throws MailWebhookRefused on a bad signature
 *     if (event === null) return new Response(null, { status: 202 }); // an event type this package does not map
 *     if (event.type === 'bounced' && event.bounceType === 'hard') await suppress(event.recipient);
 *     return new Response(null, { status: 202 });
 *   },
 * };
 * ```
 *
 * bumail signs every webhook on the [Standard Webhooks](https://www.standardwebhooks.com)
 * wire: the headers `webhook-id`, `webhook-timestamp` and `webhook-signature`
 * (`v1,<base64>`, several separated by spaces), a secret `whsec_…`,
 * HMAC-SHA256 over `${webhook-id}.${webhook-timestamp}.${body}` — the **raw**
 * body, exactly as sent. `verify` reads it itself (`request.text()`), before
 * anything parses it: a body a framework already turned into JSON has lost
 * the exact bytes the signature was computed over.
 *
 * The signature check is written here, with Web Crypto only (`crypto.subtle`,
 * `atob`/`btoa`) — no dependency, no Node built-in — so this runs on Node,
 * Bun, Deno, and an edge or workers runtime alike.
 */

import {
	type MailBounceType,
	type MailEvent,
	MailWebhookRefused,
} from '@softistx/mail';

/** What `createBumailWebhook` takes. */
export interface BumailWebhookOptions {
	/**
	 * The endpoint's signing secret, `whsec_…`. A list holds the secrets of a
	 * rotation: a request is accepted when any one of them signed it, so the
	 * old secret keeps working until bumail stops using it.
	 */
	readonly secret: string | readonly string[];
	/** How far `webhook-timestamp` may sit from now, either way. Default `300000` (5 minutes), the Standard Webhooks tolerance. */
	readonly toleranceMs?: number;
}

/**
 * The three headers `verify` reads, case-insensitively: a `Headers`, or a
 * plain record (Node's own `IncomingHttpHeaders` included — a header repeated
 * as an array answers its first value).
 */
export type MailWebhookHeaders =
	| Headers
	| Readonly<Record<string, string | readonly string[] | undefined>>;

/**
 * What `verify` takes: a `Request` (its raw body is read for you, once), or
 * `{ headers, body }` when your framework has already read the raw body as
 * text — never as parsed JSON.
 */
export type BumailWebhookRequest =
	| Request
	| { readonly headers: MailWebhookHeaders; readonly body: string };

/** One file of an inbound e-mail: fetch `url` (a signed link that expires at `InboundEmail.urlsExpireAt`) for its bytes. */
export interface InboundAttachment {
	readonly filename: string;
	readonly contentType: string;
	/** Its size in bytes. */
	readonly size: number;
	readonly url: string;
}

/** Which of the endpoint's filters matched an inbound e-mail. */
export interface InboundMatch {
	readonly kind: 'mailbox' | 'alias' | 'domain';
	readonly address: string;
}

/**
 * An e-mail bumail received, as its `email.received` webhook reports it.
 * `text` and `html` are capped (256 KB together): `truncated` says so, and
 * `raw.url` holds the whole message.
 */
export interface InboundEmail {
	/** The id of the received message. */
	readonly messageId: string;
	/** When bumail received it. */
	readonly receivedAt: Date;
	/** The SMTP envelope: who sent it and which recipient it was delivered for. */
	readonly envelope: { readonly from: string; readonly to: string };
	/** The mailbox, alias or domain filter that matched. */
	readonly matched: InboundMatch;
	/** The headers, in order, a name and a value each. */
	readonly headers: readonly (readonly [name: string, value: string])[];
	readonly subject: string;
	readonly text: string | null;
	readonly html: string | null;
	/** True when `text` or `html` were cut at the cap. */
	readonly truncated: boolean;
	readonly attachments: readonly InboundAttachment[];
	/** The whole message, as received. */
	readonly raw: { readonly url: string; readonly size: number };
	/** When the signed links of `attachments` and `raw` stop working. */
	readonly urlsExpireAt: Date | null;
}

/** Verifies bumail's webhook signature and answers what it reports. */
export interface BumailWebhook {
	/**
	 * Verifies `request` and answers the {@link MailEvent} it reports —
	 * `email.delivered` is `delivered`, `email.deferred` is `delayed`,
	 * `email.bounced` is `bounced` with `bounceType` — or `null` for an event
	 * type this package does not map (`email.received` included: read it with
	 * {@link BumailWebhook.verifyInbound}) — an absence, never a throw. Throws
	 * {@link MailWebhookRefused} when the request itself cannot be trusted: a
	 * missing or non-matching signature (`INVALID_SIGNATURE`), or a
	 * `webhook-timestamp` outside `toleranceMs` (`EXPIRED_TIMESTAMP`) — a
	 * handler answers both with `401`. Throws a bare `TypeError` for a
	 * `request` that is neither a `Request` nor `{ headers, body }`.
	 */
	verify(request: BumailWebhookRequest): Promise<MailEvent | null>;
	/**
	 * Verifies `request` the same way, and answers the {@link InboundEmail} of
	 * an `email.received` event, or `null` for any other type.
	 */
	verifyInbound(request: BumailWebhookRequest): Promise<InboundEmail | null>;
}

const DEFAULT_TOLERANCE_MS = 5 * 60 * 1000;

// What `atob` accepts: standard base64, optionally padded. Checked before the
// first `atob` call, so a malformed secret is a TypeError at wiring.
const BASE64 =
	/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

function isBase64(value: string): boolean {
	return value !== '' && BASE64.test(value);
}

function checkOptions(options: BumailWebhookOptions): readonly string[] {
	if (typeof options !== 'object' || options === null) {
		throw new TypeError(
			'createBumailWebhook: options must be an object, as { secret }',
		);
	}
	const secrets =
		typeof options.secret === 'string' ? [options.secret] : options.secret;
	if (
		!Array.isArray(secrets) ||
		secrets.length === 0 ||
		secrets.some(
			(secret) =>
				typeof secret !== 'string' ||
				!secret.startsWith('whsec_') ||
				!isBase64(secret.slice('whsec_'.length)),
		)
	) {
		throw new TypeError(
			"createBumailWebhook: secret must be the endpoint's signing secret, whsec_… — or a non-empty list of them while it rotates",
		);
	}
	if (
		options.toleranceMs !== undefined &&
		!(Number.isInteger(options.toleranceMs) && options.toleranceMs > 0)
	) {
		throw new TypeError(
			'createBumailWebhook: toleranceMs must be a positive integer',
		);
	}
	return secrets as readonly string[];
}

function base64Decode(value: string): Uint8Array<ArrayBuffer> {
	const binary = atob(value);
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) {
		bytes[index] = binary.charCodeAt(index);
	}
	return bytes;
}

/** `bytes` as base64, slice by slice, so a large body never spreads more arguments than a call takes. */
function base64Encode(bytes: Uint8Array): string {
	let binary = '';
	for (let start = 0; start < bytes.length; start += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
	}
	return btoa(binary);
}

function importKey(secret: string): Promise<CryptoKey> {
	return crypto.subtle.importKey(
		'raw',
		base64Decode(secret.slice('whsec_'.length)),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign'],
	);
}

async function sign(key: CryptoKey, content: string): Promise<string> {
	const signature = await crypto.subtle.sign(
		'HMAC',
		key,
		new TextEncoder().encode(content),
	);
	return base64Encode(new Uint8Array(signature));
}

/** Compares two base64 signatures without a timing shortcut. */
function timingSafeEqual(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let difference = 0;
	for (let index = 0; index < a.length; index += 1) {
		difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
	}
	return difference === 0;
}

function headerOf(headers: MailWebhookHeaders, name: string): string | null {
	if (headers instanceof Headers) return headers.get(name);
	for (const key of Object.keys(headers)) {
		if (key.toLowerCase() !== name) continue;
		const value = headers[key];
		if (typeof value === 'string') return value;
		if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
		return null;
	}
	return null;
}

async function requestOf(
	request: BumailWebhookRequest,
): Promise<{ headers: MailWebhookHeaders; body: string }> {
	if (typeof Request !== 'undefined' && request instanceof Request) {
		return { headers: request.headers, body: await request.text() };
	}
	if (
		typeof request !== 'object' ||
		request === null ||
		typeof (request as { body?: unknown }).body !== 'string' ||
		typeof (request as { headers?: unknown }).headers !== 'object' ||
		(request as { headers?: unknown }).headers === null
	) {
		throw new TypeError(
			'verify: request must be a Request, or { headers, body } with the raw text body',
		);
	}
	const { headers, body } = request as {
		headers: MailWebhookHeaders;
		body: string;
	};
	return { headers, body };
}

const object = (value: unknown): Record<string, unknown> | null =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;

const string = (value: unknown): string | null =>
	typeof value === 'string' && value !== '' ? value : null;

function dateOf(value: unknown): Date | null {
	const date = new Date(typeof value === 'string' ? value : Number.NaN);
	return Number.isNaN(date.getTime()) ? null : date;
}

/** `data.bounce.type`: `hard` is `hard`; `soft` and anything unrecognised is `soft` — a message never assumed permanent on a value this package does not know. */
function bounceTypeOf(bounce: unknown): MailBounceType {
	return object(bounce)?.type === 'hard' ? 'hard' : 'soft';
}

/**
 * Maps a bumail webhook payload, already parsed as JSON, to the neutral
 * shape — or `null` for an event type this package does not map, or a payload
 * too malformed to trust (no `data.sendId`, no recipient, no timestamp).
 *
 * The event's `messageId` is the send id (`data.sendId`), which is the id
 * `send` answered as `SentMail.messageId`.
 */
function eventOf(payload: unknown): MailEvent | null {
	const fields = object(payload);
	const data = object(fields?.data);
	if (fields === null || data === null) return null;
	const type = fields.type;
	if (
		type !== 'email.delivered' &&
		type !== 'email.deferred' &&
		type !== 'email.bounced'
	) {
		return null;
	}
	const messageId = string(data.sendId);
	// One recipient per event; tolerate a list and take the first.
	const to = Array.isArray(data.to) ? data.to[0] : data.to;
	const recipient = string(to);
	const timestamp = dateOf(fields.timestamp);
	if (messageId === null || recipient === null || timestamp === null) {
		return null;
	}
	const base = { messageId, recipient, timestamp, tags: {}, raw: payload };
	switch (type) {
		case 'email.delivered':
			return { type: 'delivered', ...base };
		case 'email.deferred':
			return { type: 'delayed', ...base };
		case 'email.bounced':
			return {
				type: 'bounced',
				bounceType: bounceTypeOf(data.bounce),
				...base,
			};
	}
}

/**
 * Reads the payload of an `email.received` webhook, already parsed as JSON,
 * as an {@link InboundEmail} — or `null` for any other type, or a payload
 * missing what an inbound e-mail always has (`messageId`, `envelope`,
 * `matched`, `receivedAt`, `raw`).
 */
export function parseInboundEmail(payload: unknown): InboundEmail | null {
	const fields = object(payload);
	const data = object(fields?.data);
	if (fields?.type !== 'email.received' || data === null) return null;
	const messageId = string(data.messageId);
	const receivedAt = dateOf(data.receivedAt);
	const envelope = object(data.envelope);
	const matched = object(data.matched);
	const raw = object(data.raw);
	const from = string(envelope?.from);
	const to = string(envelope?.to);
	const kind = matched?.kind;
	const address = string(matched?.address);
	const rawUrl = string(raw?.url);
	if (
		messageId === null ||
		receivedAt === null ||
		from === null ||
		to === null ||
		(kind !== 'mailbox' && kind !== 'alias' && kind !== 'domain') ||
		address === null ||
		rawUrl === null
	) {
		return null;
	}
	const headers: [string, string][] = [];
	for (const entry of Array.isArray(data.headers) ? data.headers : []) {
		if (
			Array.isArray(entry) &&
			typeof entry[0] === 'string' &&
			typeof entry[1] === 'string'
		) {
			headers.push([entry[0], entry[1]]);
		}
	}
	const attachments: InboundAttachment[] = [];
	for (const entry of Array.isArray(data.attachments) ? data.attachments : []) {
		const file = object(entry);
		const url = string(file?.url);
		if (
			file === null ||
			url === null ||
			typeof file.filename !== 'string' ||
			typeof file.contentType !== 'string' ||
			typeof file.size !== 'number'
		) {
			return null;
		}
		attachments.push({
			filename: file.filename,
			contentType: file.contentType,
			size: file.size,
			url,
		});
	}
	return {
		messageId,
		receivedAt,
		envelope: { from, to },
		matched: { kind, address },
		headers,
		subject: typeof data.subject === 'string' ? data.subject : '',
		text: typeof data.text === 'string' ? data.text : null,
		html: typeof data.html === 'string' ? data.html : null,
		truncated: data.truncated === true,
		attachments,
		raw: {
			url: rawUrl,
			size: typeof raw?.size === 'number' ? raw.size : 0,
		},
		urlsExpireAt: dateOf(data.urlsExpireAt),
	};
}

/** Creates a {@link BumailWebhook} that verifies requests against `options.secret`. */
export function createBumailWebhook(
	options: BumailWebhookOptions,
): BumailWebhook {
	const secrets = checkOptions(options);
	const keys = Promise.all(secrets.map(importKey));
	const toleranceMs = options.toleranceMs ?? DEFAULT_TOLERANCE_MS;

	/** Checks the signature and the timestamp, then answers the parsed JSON body. */
	async function payloadOf(request: BumailWebhookRequest): Promise<unknown> {
		const { headers, body } = await requestOf(request);
		const id = headerOf(headers, 'webhook-id');
		const timestamp = headerOf(headers, 'webhook-timestamp');
		const signature = headerOf(headers, 'webhook-signature');
		if (id === null || timestamp === null || signature === null) {
			throw new MailWebhookRefused(
				'INVALID_SIGNATURE',
				'verify: webhook-id, webhook-timestamp or webhook-signature is missing',
			);
		}
		if (!/^\d+$/.test(timestamp)) {
			throw new MailWebhookRefused(
				'INVALID_SIGNATURE',
				'verify: webhook-timestamp must be a Unix timestamp, in seconds',
			);
		}
		if (Math.abs(Date.now() - Number(timestamp) * 1000) > toleranceMs) {
			throw new MailWebhookRefused(
				'EXPIRED_TIMESTAMP',
				`verify: webhook-timestamp is more than ${toleranceMs}ms from now`,
			);
		}
		const content = `${id}.${timestamp}.${body}`;
		const expected = await Promise.all(
			(await keys).map((key) => sign(key, content)),
		);
		const provided = signature
			.split(/\s+/)
			.filter((part) => part.startsWith('v1,'))
			.map((part) => part.slice('v1,'.length));
		const matches = provided.some((candidate) =>
			expected.some((signed) => timingSafeEqual(candidate, signed)),
		);
		if (!matches) {
			throw new MailWebhookRefused(
				'INVALID_SIGNATURE',
				'verify: webhook-signature does not match — check the secret, and that the body given was the exact raw text bumail sent',
			);
		}
		try {
			return JSON.parse(body);
		} catch (cause) {
			throw new MailWebhookRefused(
				'INVALID_SIGNATURE',
				'verify: the signature matched but the body is not JSON — check that the exact raw body was given, not one re-serialized by a framework',
				{ cause },
			);
		}
	}

	return {
		async verify(request: BumailWebhookRequest): Promise<MailEvent | null> {
			return eventOf(await payloadOf(request));
		},
		async verifyInbound(
			request: BumailWebhookRequest,
		): Promise<InboundEmail | null> {
			return parseInboundEmail(await payloadOf(request));
		},
	};
}
