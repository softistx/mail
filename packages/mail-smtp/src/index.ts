/**
 * `@softistx/mail-smtp` — an SMTP transport for `@softistx/mail`, on the `nodemailer`
 * the application installs and configures.
 *
 * ```ts
 * import nodemailer from 'nodemailer';
 * import { createSmtpMailer } from '@softistx/mail-smtp';
 *
 * const mailer = createSmtpMailer({
 *   transporter: nodemailer.createTransport({ host, port: 587, auth }),
 *   from: { name: 'Acme', address: 'noreply@acme.test' },
 * });
 * ```
 *
 * **A failure throws** the `MailFailure` or `MailRefused` of the `@softistx/mail`
 * peer, nodemailer's error as the `cause`. Nothing is retried.
 *
 * SMTP has no way to schedule a send: a message with `scheduledAt` is refused
 * with `MailRefused` rather than sent at once, which would be wrong.
 */

import {
	type Address,
	checkMessage,
	type MailAttachment,
	type Mailer,
	MailFailure,
	type MailMessage,
	MailRefused,
	type SentMail,
} from '@softistx/mail';
import {
	causeOf,
	isRefusal,
	type SmtpSentInfo,
	throwOnPartialRejection,
} from './errors';

export type { SmtpSentInfo } from './errors';

/**
 * An address as nodemailer takes it: always an object, so nodemailer never
 * parses a string — it quotes and encodes the name itself.
 */
type NodemailerAddress = { name: string; address: string };

/**
 * The part of a nodemailer transporter this transport calls — what
 * `nodemailer.createTransport(…)` answers, from nodemailer 7 on.
 */
export interface SmtpTransporter {
	sendMail(mail: {
		from: NodemailerAddress;
		to: NodemailerAddress[];
		replyTo?: NodemailerAddress;
		subject: string;
		html: string;
		text: string;
		headers?: Record<string, string>;
		/**
		 * A `Buffer`, not a `Uint8Array`: nodemailer's own types want one, and
		 * what `nodemailer.createTransport(…)` answers then fits with no cast.
		 */
		attachments?: {
			filename: string;
			content: Buffer;
			contentType: string;
			/** The `Content-ID`, without angle brackets: an inline image. */
			cid?: string;
		}[];
		disableFileAccess: boolean;
		disableUrlAccess: boolean;
	}): Promise<SmtpSentInfo>;
}

export interface SmtpMailerOptions {
	/** `nodemailer.createTransport(…)`, configured by the application. */
	readonly transporter: SmtpTransporter;
	/** The sender of a message that names none. Without it, such a message is refused. */
	readonly from?: Address;
}

const toNodemailer = (address: Address): NodemailerAddress =>
	typeof address === 'string'
		? { name: '', address }
		: { name: address.name, address: address.address };

/**
 * An attachment as nodemailer takes it: its bytes as a `Buffer` — copied, so
 * a change the caller makes during the send reaches no one — and never a
 * `path` or an `href`, which nodemailer would read or fetch. A `contentId` is
 * nodemailer's `cid`: it writes the `Content-ID` header, marks the file
 * `inline` and puts it in a `multipart/related` beside the HTML.
 */
const toNodemailerAttachment = (attachment: MailAttachment) => ({
	filename: attachment.filename,
	content: Buffer.from(attachment.content),
	contentType: attachment.contentType,
	...(attachment.contentId === undefined ? {} : { cid: attachment.contentId }),
});

/** Creates a {@link Mailer} that hands each message to `transporter`. */
export function createSmtpMailer(options: SmtpMailerOptions): Mailer {
	if (typeof options !== 'object' || options === null) {
		throw new TypeError(
			'createSmtpMailer: options must be an object, as { transporter }',
		);
	}
	const { transporter, from } = options;
	if (
		typeof transporter !== 'object' ||
		transporter === null ||
		typeof transporter.sendMail !== 'function'
	) {
		throw new TypeError(
			'createSmtpMailer: transporter must be what nodemailer.createTransport(…) answers',
		);
	}
	if (from !== undefined) {
		// Checked once, as the message's own sender is: a wiring mistake.
		try {
			checkMessage({ to: from, subject: '', html: '', text: '' });
		} catch {
			throw new TypeError(
				'createSmtpMailer: from must be an e-mail address, as noreply@example.com or { name, address }',
			);
		}
	}

	return {
		async send(message: MailMessage): Promise<SentMail> {
			checkMessage(message);
			if (message.scheduledAt !== undefined) {
				throw new MailRefused(
					'send: scheduledAt is not supported — SMTP has no way to schedule a send, and sending it now would be wrong',
				);
			}
			const sender = message.from ?? from;
			if (sender === undefined) {
				throw new MailRefused(
					'send: from is missing — give the message a from, or createSmtpMailer a default one',
					{ transportCode: 'NO_SENDER' },
				);
			}
			const to = Array.isArray(message.to) ? message.to : [message.to];
			let info: SmtpSentInfo;
			try {
				info = await transporter.sendMail({
					from: toNodemailer(sender),
					to: to.map(toNodemailer),
					...(message.replyTo === undefined
						? {}
						: { replyTo: toNodemailer(message.replyTo) }),
					subject: message.subject,
					html: message.html,
					text: message.text,
					...(message.headers === undefined
						? {}
						: { headers: { ...message.headers } }),
					...(message.attachments === undefined ||
					message.attachments.length === 0
						? {}
						: { attachments: message.attachments.map(toNodemailerAttachment) }),
					// The parts are strings and the attachments bytes: nothing is ever
					// read from a file or a URL.
					disableFileAccess: true,
					disableUrlAccess: true,
				});
			} catch (error) {
				if (isRefusal(error)) {
					throw new MailRefused(
						'send: the SMTP server refused the message',
						causeOf(error),
					);
				}
				throw new MailFailure(
					'send: the SMTP server could not take the message',
					causeOf(error),
				);
			}
			throwOnPartialRejection(info ?? {});
			const messageId =
				typeof info?.messageId === 'string' && info.messageId !== ''
					? info.messageId
					: null;
			return { messageId };
		},
	};
}
