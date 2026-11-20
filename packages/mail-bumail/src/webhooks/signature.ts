/** The Standard Webhooks signature: Web Crypto only, no Node built-in. */

import { MailWebhookRefused } from '@softistx/mail';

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

// What `atob` accepts: standard base64, optionally padded. Checked before the
// first `atob` call, so a malformed secret is a TypeError at wiring.
const BASE64 =
	/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

export function isBase64(value: string): boolean {
	return value !== '' && BASE64.test(value);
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

export function importKey(secret: string): Promise<CryptoKey> {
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

export async function requestOf(
	request: BumailWebhookRequest,
): Promise<{ headers: MailWebhookHeaders; body: string }> {
	if (typeof Request !== 'undefined' && request instanceof Request) {
		if (request.bodyUsed) {
			throw new TypeError(
				'verify: the request body was already read — pass the raw body as { headers, body } instead',
			);
		}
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

/** The signature and timestamp checks of one request, against every secret of a rotation. */
export async function verifySignature(
	keys: readonly CryptoKey[],
	toleranceMs: number,
	headers: MailWebhookHeaders,
	body: string,
): Promise<void> {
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
	const expected = await Promise.all(keys.map((key) => sign(key, content)));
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
}
