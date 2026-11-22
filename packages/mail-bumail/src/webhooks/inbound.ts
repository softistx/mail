/** Inbound e-mail: an `email.received` payload as an `InboundEmail`. */

import { dateOf, object, string } from './events';

/** One file of an inbound e-mail: fetch `url` (a signed link that expires at `InboundEmail.urlsExpireAt`) for its bytes. */
export interface InboundAttachment {
	/** The name the MIME part gives the file, or `''` when it names none. */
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
	/**
	 * The SMTP envelope: who sent it and which recipient it was delivered for.
	 * `from` is `''` for a bounce (and some auto-replies), whose sender is the
	 * null reverse-path (`MAIL FROM:<>`); `to` is never empty.
	 */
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

/**
 * Reads the payload of an `email.received` webhook, already parsed as JSON,
 * as an {@link InboundEmail} — or `null` for any other type, or a payload
 * missing what an inbound e-mail always has (`messageId`, `envelope`,
 * `matched`, `receivedAt`, `raw`), or holding an attachment without a
 * `contentType`, a `size` or a `url`, or with a `filename` that is not a
 * string.
 *
 * Two values are valid though empty: `envelope.from` is `''` for a bounce
 * (the null reverse-path), and an attachment's `filename` is `''` when the
 * MIME part names none (the payload holds `null`, or no `filename`).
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
	// The null reverse-path of a bounce is the empty string: valid, kept as is.
	const from = typeof envelope?.from === 'string' ? envelope.from : null;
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
		// A part that names no file: `null`, or no `filename` at all.
		const unnamed = file?.filename === null || file?.filename === undefined;
		if (
			file === null ||
			url === null ||
			(!unnamed && typeof file.filename !== 'string') ||
			typeof file.contentType !== 'string' ||
			typeof file.size !== 'number'
		) {
			return null;
		}
		attachments.push({
			filename: typeof file.filename === 'string' ? file.filename : '',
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
