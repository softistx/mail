/** How Resend's answers are classified: what it answered, and the error each call throws for it. */

import {
	MAIL_TRANSPORT_CODE_PATTERN,
	MailFailure,
	MailRefused,
	MailScheduleRefused,
} from '@softistx/mail';

/**
 * What Resend answered, kept as the `cause`: a plain `Error` — a transport
 * defines no error class of its own — with the status, Resend's error name
 * (`validation_error`, `rate_limit_exceeded`…) and its message as `detail`.
 * Its own message holds the status and the name only: Resend's message can
 * quote an address, and a message reports a shape, never a value.
 */
export function resendAnswer(
	status: number,
	errorName: string | null,
	detail: string | null,
): Error & {
	readonly status: number;
	readonly errorName: string | null;
	readonly detail: string | null;
} {
	return Object.assign(
		new Error(
			`Resend answered ${status}${errorName === null ? '' : ` ${errorName}`}`,
		),
		{ status, errorName, detail },
	);
}

export const text = (value: unknown) =>
	typeof value === 'string' && value !== '' ? value : null;

/** Resend's error name when it sent one, else `HTTP_<status>`: the non-secret `transportCode` of an error. */
function transportCodeOf(
	cause: { readonly errorName: string | null },
	status: number,
): string {
	return cause.errorName !== null &&
		MAIL_TRANSPORT_CODE_PATTERN.test(cause.errorName)
		? cause.errorName
		: `HTTP_${status}`;
}

/** What Resend answered, as the `cause` of the error a call throws. */
export function answerCauseOf(
	response: Response,
	answer: Record<string, unknown>,
) {
	return resendAnswer(response.status, text(answer.name), text(answer.message));
}

/** The error `sendBatch` records for each message of a batch Resend refused or could not take. */
export function batchErrorFor(
	response: Response,
	cause: ReturnType<typeof resendAnswer>,
): MailRefused | MailFailure {
	const transportCode = transportCodeOf(cause, response.status);
	if (
		response.status === 400 ||
		response.status === 413 ||
		response.status === 422
	) {
		return new MailRefused('sendBatch: Resend refused the batch request', {
			cause,
			transportCode,
		});
	}
	return new MailFailure('sendBatch: Resend could not take the batch request', {
		cause,
		transportCode,
	});
}

/** The error `send` throws for an answer that is not a success. */
export function sendErrorFor(
	response: Response,
	answer: Record<string, unknown>,
): MailRefused | MailFailure {
	const cause = answerCauseOf(response, answer);
	// 400 and 422 are Resend refusing the message, 413 a request too large
	// to take, and a 409 invalid_idempotent_request an idempotency key
	// already used for another message: sending again cannot fix any of
	// them. Anything else — a key refused, a rate limit, an outage, a 409
	// for a send with the same key still in progress — is Resend failing
	// to take it.
	if (
		response.status === 400 ||
		response.status === 413 ||
		response.status === 422 ||
		(response.status === 409 &&
			cause.errorName === 'invalid_idempotent_request')
	) {
		return new MailRefused('send: Resend refused the message', {
			cause,
			transportCode: transportCodeOf(cause, response.status),
		});
	}
	return new MailFailure('send: Resend could not take the message', {
		cause,
		transportCode: transportCodeOf(cause, response.status),
	});
}

/**
 * The error `cancel` and `reschedule` refuse or fail with, for the same
 * answer shape (both act on a message by its Resend id): a `404` is an id
 * Resend does not hold pending, a `400` is one it already sent — Resend
 * documents neither precisely, the only two answers observed for either
 * endpoint — and anything else is a `MailFailure`, Resend's answer as the
 * `cause`.
 */
export function scheduleErrorFor(
	action: 'cancel' | 'reschedule',
	response: Response,
	answer: Record<string, unknown>,
): MailScheduleRefused | MailFailure {
	if (response.status === 404) {
		return new MailScheduleRefused(
			'UNKNOWN_ID',
			`${action}: Resend has no scheduled message with this id — it may already have been cancelled, or the id is wrong`,
		);
	}
	const cause = answerCauseOf(response, answer);
	if (response.status === 400) {
		return new MailScheduleRefused(
			'ALREADY_SENT',
			`${action}: Resend refused to ${action} this message — it has already been sent, and is no longer scheduled`,
			{ cause },
		);
	}
	return new MailFailure(`${action}: Resend could not take the request`, {
		cause,
		transportCode: transportCodeOf(cause, response.status),
	});
}
