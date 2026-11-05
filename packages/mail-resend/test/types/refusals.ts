/**
 * What `@softistx/mail-resend` refuses at COMPILE time.
 *
 * Checked by `tsc --noEmit`, never run. Every `@ts-expect-error` here is a
 * refusal that stops holding the moment the directive goes unused — so a
 * refusal that quietly weakens fails the typecheck instead of passing
 * unnoticed. The count is in the README; a count that goes down is a
 * regression.
 *
 * The calls that **must keep compiling** are here too, unmarked: a refusal
 * that refuses the correct call is a bug.
 *
 * **Twelve plausible mistakes, twelve refused.**
 */

import type {
	MailBatchResult,
	MailEvent,
	Mailer,
	MailMessage,
	MailWebhookErrorCode,
	SentMail,
} from '@softistx/mail';
import {
	createResendMailer,
	formatAddress,
	type ResendMailer,
	type ResendMailerOptions,
} from '../../src/index';
import { createResendWebhook, type ResendWebhook } from '../../src/webhooks';

declare const message: MailMessage;
declare const env: Readonly<Record<string, string | undefined>>;

// ── Must compile ─────────────────────────────────────────────────────────────
// A key from the environment, with the absence decided; a fetch of your own,
// written as a plain function; every option.
const mailer: ResendMailer = createResendMailer({
	apiKey: env.RESEND_API_KEY ?? '',
});
const full: Mailer = createResendMailer({
	apiKey: 're_123',
	from: { name: 'Acme', address: 'noreply@acme.test' },
	baseUrl: 'https://resend.proxy.example',
	fetch: (url, init) => fetch(url, init),
	timeoutMs: 10_000,
});
const sent: Promise<SentMail> = mailer.send(message);
const header: string = formatAddress({
	name: 'Doe, John',
	address: 'john@example.test',
});
void [full, sent, header];

// ── 1. No API key ────────────────────────────────────────────────────────────
// @ts-expect-error — apiKey is required.
createResendMailer({ from: 'noreply@acme.test' });

// ── 2. A key that may be undefined ───────────────────────────────────────────
// An unset variable is decided where it is read, not at the first send.
// @ts-expect-error — string, not string | undefined.
createResendMailer({ apiKey: env.RESEND_API_KEY });

// ── 3. A timeout written as a duration ───────────────────────────────────────
// @ts-expect-error — timeoutMs is a number of milliseconds.
createResendMailer({ apiKey: 're_123', timeoutMs: '30s' });

// ── 4. A default sender without its address ──────────────────────────────────
// @ts-expect-error — `{ name }` alone is not an address.
createResendMailer({ apiKey: 're_123', from: { name: 'Acme' } });

// ── 5. Resend's wire format in the options ───────────────────────────────────
// Options are camelCase; `reply_to` is only written on the wire, per message.
const snake: ResendMailerOptions = {
	apiKey: 're_123',
	// @ts-expect-error — no reply_to option: a message carries its replyTo.
	reply_to: 'x@acme.test',
};

// ── 6. A retry option ────────────────────────────────────────────────────────
// The transport tries once; retrying is the caller's decision.
// @ts-expect-error — there is no retry.
const retrying: ResendMailerOptions = { apiKey: 're_123', retries: 3 };

// ── 7. The message id read as always present ─────────────────────────────────
// @ts-expect-error — an absence is `null`: Resend may answer no id.
const id: string = (await mailer.send(message)).messageId;

// ── Must compile: a webhook, verified against a Request or { headers, body } ─
const webhook: ResendWebhook = createResendWebhook({
	secret: env.RESEND_WEBHOOK_SECRET ?? '',
});
const fromRequest: Promise<MailEvent | null> = webhook.verify(
	new Request('https://x.test'),
);
const fromParts: Promise<MailEvent | null> = webhook.verify({
	headers: {
		'svix-id': 'msg_1',
		'svix-timestamp': '1',
		'svix-signature': 'v1,x',
	},
	body: '{}',
});
void [fromRequest, fromParts];

// ── 8. No signing secret ─────────────────────────────────────────────────────
// @ts-expect-error — secret is required.
createResendWebhook({});

// ── 9. verify given a body that is not the raw text ──────────────────────────
// A parsed body cannot be verified: the signature is over the exact bytes
// Resend sent, so `body` is always a string.
webhook.verify({
	headers: {
		'svix-id': 'msg_1',
		'svix-timestamp': '1',
		'svix-signature': 'v1,x',
	},
	// @ts-expect-error — body is the raw text, not the parsed JSON.
	body: { type: 'email.delivered' },
});

// ── 10. A MailWebhookErrorCode the union does not declare ────────────────────
// @ts-expect-error — 'BAD_SIGNATURE' is not a MailWebhookErrorCode.
const badCode: MailWebhookErrorCode = 'BAD_SIGNATURE';

// ── Must compile: sendBatch, cancel and reschedule ───────────────────────────
const batchResults: Promise<readonly MailBatchResult[]> = mailer.sendBatch([
	message,
]);
const cancelled: Promise<void> = mailer.cancel('re_123');
const rescheduled: Promise<void> = mailer.reschedule(
	're_123',
	new Date(Date.now() + 60_000),
);
void [batchResults, cancelled, rescheduled];

// ── 11. sendBatch given one message, not a list ──────────────────────────────
// sendBatch takes every message at once, as a list — even of one.
// @ts-expect-error — sendBatch takes readonly MailMessage[], not one message.
mailer.sendBatch(message);

// ── 12. reschedule's scheduledAt given as an ISO string ──────────────────────
// As on MailMessage itself: a Date is checked at run time, not text that
// merely looks like one.
// @ts-expect-error — scheduledAt is a Date, not an ISO string.
mailer.reschedule('re_123', '2027-01-01T00:00:00.000Z');

void [snake, retrying, id, badCode];
