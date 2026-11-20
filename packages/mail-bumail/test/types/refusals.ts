/**
 * What `@softistx/mail-bumail` refuses at COMPILE time.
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
 * **Nine plausible mistakes, nine refused.**
 */

import type {
	MailEvent,
	Mailer,
	MailMessage,
	MailWebhookErrorCode,
	SentMail,
} from '@softistx/mail';
import {
	type BumailMailerOptions,
	createBumailMailer,
	formatAddress,
} from '../../src/index';
import {
	type BumailWebhook,
	createBumailWebhook,
	type InboundEmail,
} from '../../src/webhooks/index';

declare const message: MailMessage;
declare const env: Readonly<Record<string, string | undefined>>;

// ── Must compile ─────────────────────────────────────────────────────────────
const mailer: Mailer = createBumailMailer({
	url: 'https://mail.acme.test/graphql',
	key: env.BUMAIL_KEY ?? '',
});
const full: Mailer = createBumailMailer({
	url: 'https://mail.acme.test/graphql',
	key: 'bumail_123',
	from: { name: 'Acme', address: 'noreply@acme.test' },
	fetch: (url, init) => fetch(url, init),
	timeoutMs: 10_000,
});
const sent: Promise<SentMail> = mailer.send(message);
const header: string = formatAddress({
	name: 'Doe, John',
	address: 'john@example.test',
});
void [full, sent, header];

// ── 1. No key ────────────────────────────────────────────────────────────────
// @ts-expect-error — key is required.
createBumailMailer({ url: 'https://mail.acme.test/graphql' });

// ── 2. No endpoint ───────────────────────────────────────────────────────────
// @ts-expect-error — url is required: there is no default host.
createBumailMailer({ key: 'bumail_123' });

// ── 3. A key that may be undefined ───────────────────────────────────────────
// An unset variable is decided where it is read, not at the first send.
// @ts-expect-error — string, not string | undefined.
createBumailMailer({ url: 'https://x.test/graphql', key: env.BUMAIL_KEY });

// ── 4. A timeout written as a duration ───────────────────────────────────────
createBumailMailer({
	url: 'https://x.test/graphql',
	key: 'k',
	// @ts-expect-error — timeoutMs is a number of milliseconds.
	timeoutMs: '30s',
});

// ── 5. A retry option ────────────────────────────────────────────────────────
// The transport tries once; retrying is the caller's decision (`withRetry`).
const retrying: BumailMailerOptions = {
	url: 'https://x.test/graphql',
	key: 'k',
	// @ts-expect-error — there is no retry.
	retries: 3,
};

// ── 6. The message id read as always present ─────────────────────────────────
// @ts-expect-error — an absence is `null`, in the contract of every transport.
const id: string = (await mailer.send(message)).messageId;

// ── Must compile: a webhook, verified against a Request or { headers, body } ─
const webhook: BumailWebhook = createBumailWebhook({
	secret: env.BUMAIL_WEBHOOK_SECRET ?? '',
});
const rotating: BumailWebhook = createBumailWebhook({
	secret: ['whsec_new', 'whsec_old'],
});
const fromRequest: Promise<MailEvent | null> = webhook.verify(
	new Request('https://x.test'),
);
const inbound: Promise<InboundEmail | null> = webhook.verifyInbound({
	headers: {
		'webhook-id': 'evt_1',
		'webhook-timestamp': '1',
		'webhook-signature': 'v1,x',
	},
	body: '{}',
});
void [rotating, fromRequest, inbound];

// ── 7. No signing secret ─────────────────────────────────────────────────────
// @ts-expect-error — secret is required.
createBumailWebhook({});

// ── 8. verify given a body that is not the raw text ──────────────────────────
// A parsed body cannot be verified: the signature is over the exact bytes
// bumail sent, so `body` is always a string.
webhook.verify({
	headers: {
		'webhook-id': 'evt_1',
		'webhook-timestamp': '1',
		'webhook-signature': 'v1,x',
	},
	// @ts-expect-error — body is the raw text, not the parsed JSON.
	body: { type: 'email.delivered' },
});

// ── 9. A MailWebhookErrorCode the union does not declare ─────────────────────
// @ts-expect-error — 'BAD_SIGNATURE' is not a MailWebhookErrorCode.
const badCode: MailWebhookErrorCode = 'BAD_SIGNATURE';

void [retrying, id, badCode];
