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

import { type MailEvent, MailWebhookRefused } from '@softistx/mail';
import { eventOf } from './events';
import { type InboundEmail, parseInboundEmail } from './inbound';
import {
	type BumailWebhookRequest,
	importKey,
	isBase64,
	requestOf,
	verifySignature,
} from './signature';

export type { InboundAttachment, InboundEmail, InboundMatch } from './inbound';
export { parseInboundEmail } from './inbound';
export type { BumailWebhookRequest, MailWebhookHeaders } from './signature';

const DEFAULT_TOLERANCE_MS = 5 * 60 * 1000;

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
		await verifySignature(await keys, toleranceMs, headers, body);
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
