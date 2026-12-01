import {
	type Address,
	checkMessage,
	type MailMessage,
	MailRefused,
} from '@softistx/mail';

/**
 * An address as Resend reads it: bare, or `"name" <address>` — the name a
 * quoted string, so a comma or an angle bracket in it names no one else.
 */
export function formatAddress(address: Address): string {
	if (typeof address === 'string') return address;
	const name = address.name.replace(/[\\"]/g, (char) => `\\${char}`);
	return `"${name}" <${address.address}>`;
}

/**
 * `bytes` as base64, as Resend takes an attachment's `content` — with no Node
 * built-in, so it runs on an edge runtime. Read in slices, so a large file
 * never spreads more arguments than a call takes.
 */
function base64Of(bytes: Uint8Array): string {
	let binary = '';
	for (let start = 0; start < bytes.length; start += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
	}
	return btoa(binary);
}

/** The JSON body of `POST /emails`: `message` in Resend's field names. */
export function bodyOf(
	message: MailMessage,
	sender: Address,
): Record<string, unknown> {
	const to = Array.isArray(message.to) ? message.to : [message.to];
	return {
		from: formatAddress(sender),
		to: to.map(formatAddress),
		subject: message.subject,
		html: message.html,
		text: message.text,
		...(message.replyTo === undefined
			? {}
			: {
					// biome-ignore lint/style/useNamingConvention: Resend's wire format names the field, not us.
					reply_to: formatAddress(message.replyTo),
				}),
		...(message.headers === undefined ||
		Object.keys(message.headers).length === 0
			? {}
			: { headers: message.headers }),
		...(message.attachments === undefined || message.attachments.length === 0
			? {}
			: {
					attachments: message.attachments.map((attachment) => ({
						filename: attachment.filename,
						content: base64Of(attachment.content),
						// biome-ignore lint/style/useNamingConvention: Resend's wire format names the field, not us.
						content_type: attachment.contentType,
						...(attachment.contentId === undefined
							? {}
							: {
									// An inline image: the HTML shows it as cid:<content_id>.
									// biome-ignore lint/style/useNamingConvention: Resend's wire format names the field, not us.
									content_id: attachment.contentId,
								}),
					})),
				}),
		...(message.tags === undefined || Object.keys(message.tags).length === 0
			? {}
			: {
					tags: Object.entries(message.tags).map(([name, value]) => ({
						name,
						value,
					})),
				}),
		...(message.scheduledAt === undefined
			? {}
			: {
					// biome-ignore lint/style/useNamingConvention: Resend's wire format names the field, not us.
					scheduled_at: message.scheduledAt.toISOString(),
				}),
	};
}

/** How many tags Resend takes on one e-mail. */
export const MAX_TAGS = 75;

/**
 * How many messages `sendBatch` puts in one request to `POST /emails/batch`.
 * Resend's own limit: "Trigger up to 100 batch emails at once."
 * https://resend.com/docs/api-reference/emails/send-batch-emails
 */
export const BATCH_LIMIT = 100;

/** `items`, split into groups of at most `size`, in order. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
	const chunks: T[][] = [];
	for (let start = 0; start < items.length; start += size) {
		chunks.push(items.slice(start, start + size));
	}
	return chunks;
}

export type PreparedMessage =
	| { readonly ok: true; readonly body: Record<string, unknown> }
	| { readonly ok: false; readonly error: MailRefused };

/**
 * Checks every message for `sendBatch`, building each one's wire body or its
 * own refusal — before any of them reaches Resend. `defaultFrom` is
 * `createResendMailer`'s own `from` option, the fallback `send` uses too.
 */
export function prepareBatch(
	messages: readonly MailMessage[],
	defaultFrom: Address | undefined,
): PreparedMessage[] {
	return messages.map((message) => {
		try {
			checkMessage(message);
			const sender = message.from ?? defaultFrom;
			if (sender === undefined) {
				throw new MailRefused(
					'sendBatch: from is missing — give the message a from, or createResendMailer a default one',
					{ transportCode: 'NO_SENDER' },
				);
			}
			if (message.attachments !== undefined && message.attachments.length > 0) {
				throw new MailRefused(
					"sendBatch: attachments are not supported in a batch send — Resend's /emails/batch refuses them; send this message on its own with send",
				);
			}
			if (message.idempotencyKey !== undefined) {
				throw new MailRefused(
					'sendBatch: idempotencyKey is not supported in a batch send — Resend takes one Idempotency-Key per batch request, never one per message; send this message on its own with send',
				);
			}
			if (Object.keys(message.tags ?? {}).length > MAX_TAGS) {
				throw new MailRefused(
					`sendBatch: Resend takes at most ${MAX_TAGS} tags on one e-mail`,
				);
			}
			return { ok: true, body: bodyOf(message, sender) };
		} catch (error) {
			if (error instanceof MailRefused) return { ok: false, error };
			throw error;
		}
	});
}
