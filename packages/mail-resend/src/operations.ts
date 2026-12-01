import {
	checkMessage,
	checkScheduledAt,
	type MailBatchResult,
	MailFailure,
	type MailMessage,
	MailRefused,
	type SentMail,
} from '@softistx/mail';
import { resendCall } from './call';
import {
	answerCauseOf,
	batchErrorFor,
	scheduleErrorFor,
	sendErrorFor,
	text,
} from './errors';
import type { ResendMailerOptions } from './options';
import {
	BATCH_LIMIT,
	bodyOf,
	chunk,
	MAX_TAGS,
	type PreparedMessage,
	prepareBatch,
} from './request';

/** What every call to Resend shares: how to reach it and as whom. */
export interface ResendDeps {
	readonly post: (url: string, init: RequestInit) => Promise<Response>;
	readonly endpoint: string;
	readonly apiKey: string;
	readonly timeoutMs: number;
	readonly from: ResendMailerOptions['from'];
}

/**
 * Sends one chunk of up to `BATCH_LIMIT` already-prepared messages to
 * `POST /emails/batch`, and writes each one's {@link MailBatchResult} into
 * `results`, at its original index in the caller's `messages`.
 *
 * Resend answers the whole request as one: a refusal or a failure marks
 * every message of this chunk the same way. A `2xx` answer whose `data` is
 * shorter than the chunk (a malformed answer) marks the missing entries
 * `failed` too, rather than `sent` with no id — an answer this shape is not
 * one this transport trusts.
 */
async function sendBatchChunk(
	post: (url: string, init: RequestInit) => Promise<Response>,
	endpoint: string,
	apiKey: string,
	timeoutMs: number,
	group: readonly number[],
	prepared: readonly PreparedMessage[],
	results: MailBatchResult[],
): Promise<void> {
	const payload = group.map(
		(index) =>
			(
				prepared[index] as {
					readonly ok: true;
					readonly body: Record<string, unknown>;
				}
			).body,
	);
	try {
		const { response, answer } = await resendCall(
			post,
			`${endpoint}/batch`,
			{ method: 'POST', body: payload },
			apiKey,
			timeoutMs,
			'sendBatch',
		);
		if (!response.ok) {
			const cause = answerCauseOf(response, answer);
			for (const index of group) {
				const error = batchErrorFor(response, cause);
				results[index] =
					error instanceof MailRefused
						? { status: 'refused', error }
						: { status: 'failed', error };
			}
			return;
		}
		const data = Array.isArray(answer.data) ? answer.data : [];
		group.forEach((index, position) => {
			const entry = data[position];
			if (typeof entry !== 'object' || entry === null) {
				results[index] = {
					status: 'failed',
					error: new MailFailure(
						"sendBatch: Resend's batch answer did not include this message",
					),
				};
				return;
			}
			results[index] = {
				status: 'sent',
				sentMail: { messageId: text((entry as Record<string, unknown>).id) },
			};
		});
	} catch (error) {
		if (!(error instanceof MailFailure)) throw error;
		for (const index of group) results[index] = { status: 'failed', error };
	}
}

/** `send`: one message to `POST /emails`. */
export async function sendOne(
	deps: ResendDeps,
	message: MailMessage,
): Promise<SentMail> {
	checkMessage(message);
	const sender = message.from ?? deps.from;
	if (sender === undefined) {
		throw new MailRefused(
			'send: from is missing — give the message a from, or createResendMailer a default one',
			{ transportCode: 'NO_SENDER' },
		);
	}
	if (Object.keys(message.tags ?? {}).length > MAX_TAGS) {
		throw new MailRefused(
			`send: Resend takes at most ${MAX_TAGS} tags on one e-mail`,
		);
	}
	const body = bodyOf(message, sender);
	const { response, answer } = await resendCall(
		deps.post,
		deps.endpoint,
		{
			method: 'POST',
			body,
			headers:
				message.idempotencyKey === undefined
					? {}
					: { 'idempotency-key': message.idempotencyKey },
		},
		deps.apiKey,
		deps.timeoutMs,
		'send',
	);
	if (response.ok) return { messageId: text(answer.id) };

	throw sendErrorFor(response, answer);
}

/** `sendBatch`: many messages, in requests of at most `BATCH_LIMIT`. */
export async function sendBatchOf(
	deps: ResendDeps,
	messages: readonly MailMessage[],
): Promise<readonly MailBatchResult[]> {
	if (!Array.isArray(messages)) {
		throw new TypeError('sendBatch: messages must be an array of MailMessage');
	}
	const prepared = prepareBatch(messages, deps.from);
	const results: MailBatchResult[] = new Array(messages.length);
	prepared.forEach((item, index) => {
		if (!item.ok) results[index] = { status: 'refused', error: item.error };
	});
	const pending = prepared
		.map((item, index) => (item.ok ? index : -1))
		.filter((index) => index >= 0);

	for (const group of chunk(pending, BATCH_LIMIT)) {
		await sendBatchChunk(
			deps.post,
			deps.endpoint,
			deps.apiKey,
			deps.timeoutMs,
			group,
			prepared,
			results,
		);
	}
	return results;
}

/** `cancel`: `POST /emails/{id}/cancel`. */
export async function cancelOne(
	deps: ResendDeps,
	messageId: string,
): Promise<void> {
	if (typeof messageId !== 'string' || messageId === '') {
		throw new TypeError('cancel: messageId must be the id send answered');
	}
	const { response, answer } = await resendCall(
		deps.post,
		`${deps.endpoint}/${encodeURIComponent(messageId)}/cancel`,
		{ method: 'POST' },
		deps.apiKey,
		deps.timeoutMs,
		'cancel',
	);
	if (response.ok) return;
	throw scheduleErrorFor('cancel', response, answer);
}

/** `reschedule`: `PATCH /emails/{id}`. */
export async function rescheduleOne(
	deps: ResendDeps,
	messageId: string,
	scheduledAt: Date,
): Promise<void> {
	if (typeof messageId !== 'string' || messageId === '') {
		throw new TypeError('reschedule: messageId must be the id send answered');
	}
	checkScheduledAt(scheduledAt, 'reschedule');
	const { response, answer } = await resendCall(
		deps.post,
		`${deps.endpoint}/${encodeURIComponent(messageId)}`,
		{
			method: 'PATCH',
			body: {
				// biome-ignore lint/style/useNamingConvention: Resend's wire format names the field, not us.
				scheduled_at: scheduledAt.toISOString(),
			},
		},
		deps.apiKey,
		deps.timeoutMs,
		'reschedule',
	);
	if (response.ok) return;
	throw scheduleErrorFor('reschedule', response, answer);
}
