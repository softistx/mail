/**
 * `@softistx/mail-resend` — a Resend transport for `@softistx/mail`, over `fetch`,
 * with no SDK.
 *
 * ```ts
 * import { createResendMailer } from '@softistx/mail-resend';
 *
 * const mailer = createResendMailer({
 *   apiKey: process.env.RESEND_API_KEY ?? '',
 *   from: { name: 'Acme', address: 'noreply@acme.test' },
 * });
 * ```
 *
 * **A failure throws** the `MailFailure` or `MailRefused` of the `@softistx/mail`
 * peer, what Resend answered as the `cause`. Nothing is retried; a message's
 * `idempotencyKey` is sent as Resend's `Idempotency-Key`, so a retry the
 * caller makes delivers once. A message's `tags` are sent as Resend's `tags`,
 * to group sends in its dashboard and webhooks. A message's `scheduledAt` is
 * sent as Resend's `scheduled_at`, ISO 8601: Resend still answers an id right
 * away, and sends the e-mail itself later. `checkMessage`, called from its
 * `@softistx/mail` peer, already holds it to Resend's own 30-day limit.
 *
 * The mailer also has `sendBatch` (Resend's `POST /emails/batch`), `cancel`
 * and `reschedule` (`POST` and `PATCH /emails/{id}`) — see {@link ResendMailer}.
 */

import type {
	MailBatchResult,
	Mailer,
	MailMessage,
	MailScheduleRefused,
	SentMail,
} from '@softistx/mail';
import { cancelOne, rescheduleOne, sendBatchOf, sendOne } from './operations';
import { checkOptions, type ResendMailerOptions } from './options';

export type { ResendMailerOptions } from './options';
export { formatAddress } from './request';

/**
 * What `createResendMailer` answers: a {@link Mailer}, plus what only Resend
 * offers.
 */
export interface ResendMailer extends Mailer {
	/**
	 * Sends many messages in one call to Resend's `POST /emails/batch` — up to
	 * 100 per request, Resend's own limit ("Trigger up to 100 batch emails at
	 * once."); above it, `sendBatch` splits `messages` into as many requests as
	 * it takes, in order. Every message is checked with `checkMessage` before
	 * any request goes out — a message that fails it is `refused` on its own,
	 * and never reaches Resend.
	 *
	 * Two things `send` takes are refused in a batch instead, each on its own
	 * message, the rest unaffected:
	 *
	 * - **an attachment**: "The attachments field is not supported yet" in a
	 *   batch request
	 *   (https://resend.com/docs/api-reference/emails/send-batch-emails);
	 * - **its own `idempotencyKey`**: Resend takes one `Idempotency-Key` per
	 *   batch *request*, in the header, never one per message inside it — a
	 *   key on one of several messages cannot be honoured, and no
	 *   `Idempotency-Key` header is sent for a batch request at all, so
	 *   retrying `sendBatch` itself can duplicate every message that went
	 *   through.
	 *
	 * Resend answers one request of up to 100 as a whole: if it refuses the
	 * request (a malformed message anywhere in it) or cannot be reached, every
	 * message of that request is reported the same way — `refused` or
	 * `failed` — because Resend gives back one answer for the whole request,
	 * never one per message. A request further along that Resend does accept
	 * still runs, and is reported on its own.
	 */
	sendBatch(
		messages: readonly MailMessage[],
	): Promise<readonly MailBatchResult[]>;

	/**
	 * Cancels a message `send` scheduled ahead, that Resend has not sent yet:
	 * `POST /emails/{id}/cancel`
	 * (https://resend.com/docs/api-reference/emails/cancel-email). Resolves
	 * once cancelled.
	 *
	 * Resend does not document what it answers for an id it already sent, or
	 * one it never held: this reads a `404` as {@link MailScheduleRefused}
	 * code `UNKNOWN_ID`, and a `400` as code `ALREADY_SENT` — the only two
	 * answers observed for this endpoint. Anything else is a `MailFailure`,
	 * Resend's answer as the `cause`.
	 */
	cancel(messageId: string): Promise<void>;

	/**
	 * Reschedules a message `send` scheduled ahead, to a new `scheduledAt`:
	 * Resend's `PATCH /emails/{id}`
	 * (https://resend.com/docs/api-reference/emails/update-email). The same
	 * rule `checkMessage` holds `send`'s own `scheduledAt` to — a valid `Date`,
	 * no earlier than now and no more than 30 days ahead — applies here too.
	 * Refuses the way `cancel` does when `messageId` is unknown or already
	 * sent.
	 */
	reschedule(messageId: string, scheduledAt: Date): Promise<void>;
}

/** Creates a {@link ResendMailer} that sends each message through Resend's API. */
export function createResendMailer(options: ResendMailerOptions): ResendMailer {
	checkOptions(options);
	const deps = {
		post:
			options.fetch ??
			((url: string, init: RequestInit) => globalThis.fetch(url, init)),
		endpoint: `${(options.baseUrl ?? 'https://api.resend.com').replace(/\/+$/, '')}/emails`,
		apiKey: options.apiKey,
		timeoutMs: options.timeoutMs ?? 30_000,
		from: options.from,
	};
	return {
		send: (message: MailMessage): Promise<SentMail> => sendOne(deps, message),
		sendBatch: (messages: readonly MailMessage[]) =>
			sendBatchOf(deps, messages),
		cancel: (messageId: string) => cancelOne(deps, messageId),
		reschedule: (messageId: string, scheduledAt: Date) =>
			rescheduleOne(deps, messageId, scheduledAt),
	};
}
