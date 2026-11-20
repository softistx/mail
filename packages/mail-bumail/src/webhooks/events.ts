/** Delivery events: a bumail payload as a neutral `MailEvent`. */

import type { MailBounceType, MailEvent } from '@softistx/mail';

export const object = (value: unknown): Record<string, unknown> | null =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;

export const string = (value: unknown): string | null =>
	typeof value === 'string' && value !== '' ? value : null;

export function dateOf(value: unknown): Date | null {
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
export function eventOf(payload: unknown): MailEvent | null {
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
