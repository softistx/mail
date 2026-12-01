/**
 * `@softistx/mail` — the run-time side of transactional e-mail: the `Mailer` port
 * a transport implements, the shapes it sends, the errors it throws, a memory
 * transport for tests, and locale selection. No dependency, and no Node
 * built-in: it runs anywhere. The renderer that fills a build of
 * `@softistx/mail-i18n` is `@softistx/mail/renderer`, which reads files.
 *
 * ## The one rule this package is built around
 *
 * **A failure throws.** A transport that could not hand a message over rejects
 * with `MailFailure`; it never answers `false` and never logs and resolves. A
 * caller that maps a failed send to "sent" has told a user to check an inbox
 * that will stay empty. `@softistx/mail/conformance` fails a transport that breaks
 * it.
 */

export { sendBatch } from './batch';
export {
	type ConsoleMailerOptions,
	createConsoleMailer,
	DEFAULT_TOKEN_PARAMS,
	redactTokens,
} from './console';
export {
	MAIL_TRANSPORT_CODE_PATTERN,
	MailError,
	type MailErrorCode,
	type MailErrorOptions,
	MailFailure,
	MailRefused,
} from './errors';
export {
	type MailBouncedEvent,
	type MailBounceType,
	type MailClickedEvent,
	type MailComplainedEvent,
	type MailDelayedEvent,
	type MailDeliveredEvent,
	type MailEvent,
	type MailEventType,
	type MailOpenedEvent,
	type MailWebhookErrorCode,
	MailWebhookRefused,
} from './events';
export { parseAcceptLanguage, pickLocale, type WantedLocales } from './locale';
export {
	createMemoryMailer,
	type MemoryMail,
	type MemoryMailer,
} from './memory';
export {
	addressOf,
	checkMessage,
	checkScheduledAt,
	recipientsOf,
} from './message';
export {
	type ProbeMailerOptions,
	type ProbeMailerResult,
	probeMailer,
} from './probe';
export {
	type MailRetryOptions,
	type RetryExhausted,
	withRetry,
} from './retry';
export {
	type MailScheduleErrorCode,
	MailScheduleRefused,
} from './schedule';
export type {
	Address,
	MailAttachment,
	MailBatchResult,
	Mailer,
	MailMessage,
	Rendered,
	SentMail,
} from './types';
export {
	type ListUnsubscribeHeaders,
	type ListUnsubscribeOptions,
	listUnsubscribe,
} from './unsubscribe';
