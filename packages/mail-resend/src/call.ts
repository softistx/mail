import { MailFailure } from '@softistx/mail';

/**
 * Settles with `work`, or rejects with the signal's reason once it aborts —
 * so the timeout holds even with an injected `fetch` that ignores the signal.
 */
function beforeAbort<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const abort = () => reject(signal.reason);
		if (signal.aborted) return abort();
		signal.addEventListener('abort', abort, { once: true });
		work.then(
			(value) => {
				signal.removeEventListener('abort', abort);
				resolve(value);
			},
			(error: unknown) => {
				signal.removeEventListener('abort', abort);
				reject(error);
			},
		);
	});
}

/** The JSON body of an answer, or `{}` when it is not JSON or never ends. */
async function readAnswer(
	response: Response,
	signal: AbortSignal,
): Promise<Record<string, unknown>> {
	const body: unknown = await beforeAbort(response.json(), signal).then(
		(value: unknown) => value,
		() => null,
	);
	return typeof body === 'object' && body !== null
		? (body as Record<string, unknown>)
		: {};
}

/**
 * One raw call to Resend, shared by `send`, `sendBatch`, `cancel` and
 * `reschedule`: applies the timeout, and throws `MailFailure` — named for
 * `action` — for a network problem or a timeout. Everything about the
 * answer past that — its status, its body — is the caller's to read: this
 * never decides refused from failed, since the two calls that share a status
 * code (`send`'s and `sendBatch`'s 400, `cancel`'s and `reschedule`'s 400)
 * read it differently.
 */
export async function resendCall(
	post: (url: string, init: RequestInit) => Promise<Response>,
	url: string,
	init: {
		readonly method: string;
		readonly body?: unknown;
		readonly headers?: Readonly<Record<string, string>>;
	},
	apiKey: string,
	timeoutMs: number,
	action: string,
): Promise<{
	readonly response: Response;
	readonly answer: Record<string, unknown>;
}> {
	const signal = AbortSignal.timeout(timeoutMs);
	let response: Response;
	try {
		response = await beforeAbort(
			post(url, {
				method: init.method,
				headers: {
					authorization: `Bearer ${apiKey}`,
					...(init.body === undefined
						? {}
						: { 'content-type': 'application/json' }),
					...init.headers,
				},
				...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
				signal,
			}),
			signal,
		);
	} catch (error) {
		if (error instanceof DOMException && error.name === 'TimeoutError') {
			throw new MailFailure(
				`${action}: Resend did not answer within ${timeoutMs} ms`,
				{
					cause: error,
					transportCode: 'ETIMEDOUT',
				},
			);
		}
		throw new MailFailure(`${action}: Resend could not be reached`, {
			cause: error,
			transportCode: 'ECONNECTION',
		});
	}
	const answer = await readAnswer(response, signal);
	return { response, answer };
}
