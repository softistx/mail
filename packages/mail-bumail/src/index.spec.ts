import { describe, expect, it, test } from 'bun:test';
import { MailFailure, MailRefused, sendBatch, withRetry } from '@softistx/mail';
import {
	type DeliveredMail,
	describeMailer,
	type MailerHarness,
	sampleMessage,
} from '@softistx/mail/conformance';
import { answerOf, createBumailMailer, formatAddress, probeKey } from './index';

const KEY = 'bumail_test_5ecr3t';

type Fault =
	| {
			readonly code: string;
			readonly retryAfter?: number;
			readonly status?: number;
	  }
	| 'outage'
	| 'tooLargeHttp'
	| 'rateLimitHttp'
	| 'unauthorized'
	| 'bareUnauthorized'
	| 'forbidden403'
	| 'noId'
	| 'notJson'
	| 'refusedStatus'
	| 'hang';

interface Attached {
	filename: string;
	contentType: string;
	contentBase64: string;
}

interface Received {
	readonly headers: Headers;
	readonly body: {
		query: string;
		variables: { input: Record<string, unknown> };
	};
}

/**
 * The bare addresses of one `to` entry, read as an RFC 5322 address list —
 * as Resend reads it: a comma or an angle bracket inside a quoted name is
 * part of the name, and names no one.
 */
function addressesIn(entry: string): string[] {
	const found: string[] = [];
	let quoted = false;
	let angle: string | null = null;
	let bare = '';
	for (let i = 0; i < entry.length; i += 1) {
		const char = entry.charAt(i);
		if (quoted) {
			if (char === '\\') i += 1;
			else if (char === '"') quoted = false;
			continue;
		}
		if (angle !== null) {
			if (char === '>') {
				found.push(angle.trim());
				angle = null;
				bare = '';
			} else angle += char;
			continue;
		}
		if (char === '"') quoted = true;
		else if (char === '<') angle = '';
		else if (char === ',') {
			if (bare.trim() !== '') found.push(bare.trim());
			bare = '';
		} else bare += char;
	}
	if (bare.trim() !== '' && !bare.includes(' ')) found.push(bare.trim());
	return found;
}

/** A local GraphQL server answering `sendEmail` as bumail does. It keeps what it accepted and fails on demand. */
function startBumail() {
	const received: Received[] = [];
	const delivered: DeliveredMail[] = [];
	const faults: Fault[] = [];
	const keys = new Map<string, { body: string; id: string }>();
	let attempts = 0;
	const refuse = (code: string, retryAfter?: number, status = 200) =>
		Response.json(
			{
				data: null,
				errors: [
					{
						message: `${code} for ada@example.com`,
						extensions: {
							code,
							...(retryAfter === undefined ? {} : { retryAfter }),
						},
					},
				],
			},
			{
				status,
				headers:
					retryAfter === undefined ? {} : { 'retry-after': String(retryAfter) },
			},
		);

	const server = Bun.serve({
		port: 0,
		hostname: '127.0.0.1',
		async fetch(request) {
			const body = (await request.json()) as Received['body'];
			received.push({ headers: request.headers, body });
			if (request.headers.get('authorization') !== `Bearer ${KEY}`) {
				return refuse('UNAUTHENTICATED', undefined, 401);
			}
			attempts += 1;
			const fault = faults.shift();
			if (fault === 'hang') {
				await Bun.sleep(1_000);
				return Response.json({ data: { sendEmail: { id: 'too-late' } } });
			}
			if (fault === 'outage') return new Response('down', { status: 503 });
			if (fault === 'tooLargeHttp')
				return new Response('too big', { status: 413 });
			if (fault === 'rateLimitHttp') {
				return new Response('slow down', {
					status: 429,
					headers: { 'retry-after': '7' },
				});
			}
			if (fault === 'bareUnauthorized')
				return new Response('', { status: 401 });
			if (fault === 'forbidden403') return refuse('FORBIDDEN', undefined, 403);
			if (fault === 'unauthorized')
				return refuse('UNAUTHENTICATED', undefined, 401);
			if (fault === 'noId') return Response.json({ data: { sendEmail: {} } });
			if (fault === 'notJson') return new Response('ok', { status: 200 });
			if (fault === 'refusedStatus') {
				return Response.json({
					data: { sendEmail: { id: 'x', status: 'REFUSED' } },
				});
			}
			if (fault !== undefined)
				return refuse(fault.code, fault.retryAfter, fault.status);

			const input = body.variables.input;
			const key = input.idempotencyKey as string | undefined;
			const known = key === undefined ? undefined : keys.get(key);
			if (known !== undefined) {
				return known.body === JSON.stringify(input)
					? Response.json({
							data: { sendEmail: { id: known.id, replayed: true } },
						})
					: refuse('SEND_IDEMPOTENCY_CONFLICT');
			}
			delivered.push({
				to: (input.to as string[]).flatMap(addressesIn),
				subject: String(input.subject),
				html: String(input.html),
				text: String(input.text),
				attachments: ((input.attachments ?? []) as Attached[]).map((file) => ({
					filename: file.filename,
					contentType: file.contentType,
					content: Uint8Array.from(atob(file.contentBase64), (char) =>
						char.charCodeAt(0),
					),
				})),
			});
			const id = `send-${delivered.length}`;
			if (key !== undefined) keys.set(key, { body: JSON.stringify(input), id });
			return Response.json({
				data: {
					sendEmail: {
						id,
						messageId: `<${id}@bumail.test>`,
						status: 'ACCEPTED',
						suppressed: [],
						replayed: false,
					},
				},
			});
		},
	});
	return {
		url: `http://127.0.0.1:${server.port}/graphql`,
		received,
		delivered,
		faults,
		attempts: () => attempts,
		close: () => server.stop(true),
	};
}

const FROM = { name: 'Acme', address: 'noreply@acme.test' };

const harness: MailerHarness = {
	async open() {
		const bumail = startBumail();
		return {
			mailer: createBumailMailer({ url: bumail.url, key: KEY, from: FROM }),
			delivered: async () => [...bumail.delivered],
			faults: {
				async failNext(kind) {
					bumail.faults.push(
						kind === 'outage' ? 'outage' : { code: 'SEND_REFUSED' },
					);
				},
				async attempts() {
					return bumail.attempts();
				},
			},
			close: () => bumail.close(),
		};
	},
};

describeMailer({
	name: 'createBumailMailer',
	harness,
	runner: { describe, it },
	skip: {
		'send.inlineImage':
			"sendEmail's SendAttachmentInput has no content id; the transport refuses an inline image instead (see 'refuses an inline image')",
	},
});

async function withBumail<T>(
	run: (bumail: ReturnType<typeof startBumail>) => Promise<T>,
): Promise<T> {
	const bumail = startBumail();
	try {
		return await run(bumail);
	} finally {
		await bumail.close();
	}
}

async function sendWith(fault: Fault, timeoutMs?: number) {
	return withBumail(async (bumail) => {
		bumail.faults.push(fault);
		const mailer = createBumailMailer({
			url: bumail.url,
			key: KEY,
			from: FROM,
			...(timeoutMs === undefined ? {} : { timeoutMs }),
		});
		const outcome = await mailer.send(sampleMessage).then(
			(sent) => ({ sent, error: null as unknown }),
			(error: unknown) => ({ sent: null, error }),
		);
		return { ...outcome, attempts: bumail.attempts() };
	});
}

describe('createBumailMailer, the request', () => {
	test('maps a message to the sendEmail mutation, with the bearer key', async () => {
		await withBumail(async (bumail) => {
			const mailer = createBumailMailer({
				url: bumail.url,
				key: KEY,
				from: FROM,
			});
			const sent = await mailer.send({
				subject: 'Hello',
				html: '<p>Hi</p>',
				text: 'Hi',
				to: [
					'ada@example.com',
					{ name: 'Grace, "Amazing" H', address: 'grace@example.com' },
				],
				replyTo: 'help@acme.test',
				headers: {
					'X-Order': '42',
					'List-Unsubscribe': '<mailto:u@acme.test>',
				},
				attachments: [
					{
						filename: 'a.txt',
						contentType: 'text/plain',
						content: new Uint8Array([104, 105]),
					},
				],
				idempotencyKey: 'order-42/receipt',
				tags: { category: 'receipt' },
			});
			expect(sent).toEqual({ messageId: 'send-1' });
			const [request] = bumail.received;
			expect(request?.headers.get('authorization')).toBe(`Bearer ${KEY}`);
			expect(request?.body.query).toContain('sendEmail(input: $input)');
			expect(request?.body.variables.input).toEqual({
				from: '"Acme" <noreply@acme.test>',
				to: ['ada@example.com', '"Grace, \\"Amazing\\" H" <grace@example.com>'],
				subject: 'Hello',
				html: '<p>Hi</p>',
				text: 'Hi',
				replyTo: 'help@acme.test',
				headers: [
					{ name: 'X-Order', value: '42' },
					{ name: 'List-Unsubscribe', value: '<mailto:u@acme.test>' },
				],
				attachments: [
					{
						filename: 'a.txt',
						contentType: 'text/plain',
						contentBase64: 'aGk=',
					},
				],
				idempotencyKey: 'order-42/receipt',
			});
		});
	});

	test("a message's own from beats the default, and none at all is refused", async () => {
		await withBumail(async (bumail) => {
			const mailer = createBumailMailer({ url: bumail.url, key: KEY });
			const { from: _from, ...noFrom } = sampleMessage;
			const error = await mailer.send(noFrom).then(
				() => null,
				(e: unknown) => e,
			);
			expect(error).toBeInstanceOf(MailRefused);
			expect(bumail.attempts()).toBe(0);
			await mailer.send({ ...sampleMessage, from: 'own@acme.test' });
			expect(bumail.received[0]?.body.variables.input.from).toBe(
				'own@acme.test',
			);
		});
	});

	test('the same idempotency key answers the first send again', async () => {
		await withBumail(async (bumail) => {
			const mailer = createBumailMailer({
				url: bumail.url,
				key: KEY,
				from: FROM,
			});
			const message = { ...sampleMessage, idempotencyKey: 'k-1' };
			const first = await mailer.send(message);
			const again = await mailer.send(message);
			expect(again).toEqual(first);
			expect(bumail.delivered).toHaveLength(1);
			const conflict = await mailer
				.send({ ...message, subject: 'Another' })
				.then(
					() => null,
					(e: unknown) => e,
				);
			expect(conflict).toBeInstanceOf(MailRefused);
			expect((conflict as MailRefused).cause).toMatchObject({
				code: 'SEND_IDEMPOTENCY_CONFLICT',
			});
		});
	});

	test('scheduledAt is refused with MailRefused, and nothing goes out', async () => {
		await withBumail(async (bumail) => {
			const mailer = createBumailMailer({
				url: bumail.url,
				key: KEY,
				from: FROM,
			});
			const error = await mailer
				.send({
					...sampleMessage,
					scheduledAt: new Date(Date.now() + 24 * 3_600_000),
				})
				.then(
					() => null,
					(e: unknown) => e,
				);
			expect(error).toBeInstanceOf(MailRefused);
			expect((error as MailRefused).message).toContain('scheduledAt');
			expect(bumail.received).toHaveLength(0);
		});
	});

	test('refuses an inline image', async () => {
		await withBumail(async (bumail) => {
			const mailer = createBumailMailer({
				url: bumail.url,
				key: KEY,
				from: FROM,
			});
			const error = await mailer
				.send({
					...sampleMessage,
					html: '<img src="cid:logo">',
					attachments: [
						{
							filename: 'logo.png',
							contentType: 'image/png',
							content: new Uint8Array([1]),
							contentId: 'logo',
						},
					],
				})
				.then(
					() => null,
					(e: unknown) => e,
				);
			expect(error).toBeInstanceOf(MailRefused);
			expect(bumail.received).toHaveLength(0);
		});
	});

	test('sendBatch of @softistx/mail sends each message in turn', async () => {
		await withBumail(async (bumail) => {
			const mailer = createBumailMailer({
				url: bumail.url,
				key: KEY,
				from: FROM,
			});
			const results = await sendBatch(mailer, [
				{ ...sampleMessage, subject: 'One' },
				{ ...sampleMessage, subject: 'Two' },
			]);
			expect(results.map((result) => result.status)).toEqual(['sent', 'sent']);
			expect(bumail.delivered.map((mail) => mail.subject)).toEqual([
				'One',
				'Two',
			]);
		});
	});

	test('formatAddress quotes a name', () => {
		expect(formatAddress('a@b.test')).toBe('a@b.test');
		expect(formatAddress({ name: 'A, B', address: 'a@b.test' })).toBe(
			'"A, B" <a@b.test>',
		);
	});
});

describe('createBumailMailer, refusals and failures', () => {
	for (const code of [
		'INVALID',
		'SEND_HEADER_FORBIDDEN',
		'SEND_TOO_LARGE',
		'SEND_DOMAIN_FORBIDDEN',
		'SEND_DOMAIN_UNVERIFIED',
		'SEND_DKIM_MISSING',
		'SEND_IDEMPOTENCY_CONFLICT',
		'SEND_RECIPIENTS_SUPPRESSED',
		'SEND_REFUSED',
	]) {
		test(`${code} is a refusal, the code kept on the cause`, async () => {
			const { error, attempts } = await sendWith({ code });
			expect(error).toBeInstanceOf(MailRefused);
			expect((error as MailRefused).cause).toMatchObject({ code, status: 200 });
			expect((error as MailRefused).transportCode).toBe(code);
			// A message reports a shape, never a value: bumail's own text may quote an address.
			expect((error as MailRefused).message).not.toContain('ada@example.com');
			expect(((error as MailRefused).cause as Error).message).not.toContain(
				'ada@example.com',
			);
			expect(
				((error as MailRefused).cause as { detail: string }).detail,
			).toContain(code);
			expect(attempts).toBe(1);
		});
	}

	for (const code of [
		'TENANT_SUSPENDED',
		'SEND_QUOTA_EXCEEDED',
		'SEND_UNAVAILABLE',
		'SOMETHING_NEW',
	]) {
		test(`${code} is a failure, the code kept on the cause`, async () => {
			const { error, attempts } = await sendWith({ code });
			expect(error).toBeInstanceOf(MailFailure);
			expect((error as MailFailure).cause).toMatchObject({ code });
			expect((error as MailFailure).transportCode).toBe(code);
			expect(attempts).toBe(1);
		});
	}

	test('a code that does not match the pattern falls back to HTTP_<status>, or GRAPHQL_ERROR at HTTP 200', async () => {
		const http = await sendWith({ code: 'bad code!', status: 422 });
		expect(http.error).toBeInstanceOf(MailFailure);
		expect((http.error as MailFailure).transportCode).toBe('HTTP_422');
		const graphql = await sendWith({ code: 'bad code!' });
		expect((graphql.error as MailFailure).transportCode).toBe('GRAPHQL_ERROR');
	});

	test('SEND_RATE_LIMITED is a failure carrying extensions.retryAfter as retryAfterMs, where withRetry reads it', async () => {
		const { error } = await sendWith({
			code: 'SEND_RATE_LIMITED',
			retryAfter: 3,
		});
		expect(error).toBeInstanceOf(MailFailure);
		expect((error as { retryAfterMs: number }).retryAfterMs).toBe(3000);
		expect((error as MailFailure).cause).toMatchObject({
			code: 'SEND_RATE_LIMITED',
			retryAfterMs: 3000,
		});
	});

	test('SEND_QUOTA_EXCEEDED keeps retryAfter on the cause only, so withRetry never sleeps on it', async () => {
		const { error } = await sendWith({
			code: 'SEND_QUOTA_EXCEEDED',
			retryAfter: 36000,
		});
		expect(error).toBeInstanceOf(MailFailure);
		expect((error as { retryAfterMs?: number }).retryAfterMs).toBeUndefined();
		expect((error as MailFailure).cause).toMatchObject({
			code: 'SEND_QUOTA_EXCEEDED',
			retryAfterMs: 36_000_000,
		});
	});

	test('withRetry waits the Retry-After of a rate limit, once', async () => {
		await withBumail(async (bumail) => {
			bumail.faults.push({ code: 'SEND_RATE_LIMITED', retryAfter: 0 });
			const mailer = withRetry(
				createBumailMailer({ url: bumail.url, key: KEY, from: FROM }),
				{ attempts: 2 },
			);
			const sent = await mailer.send(sampleMessage);
			expect(sent.messageId).toBe('send-1');
			expect(bumail.attempts()).toBe(2);
		});
	});

	test('an HTTP 429 with a Retry-After header is a failure with retryAfterMs', async () => {
		const { error } = await sendWith('rateLimitHttp');
		expect(error).toBeInstanceOf(MailFailure);
		expect((error as { retryAfterMs: number }).retryAfterMs).toBe(7000);
		expect((error as MailFailure).cause).toMatchObject({
			status: 429,
			code: null,
		});
	});

	test('a Retry-After HTTP date is read too', async () => {
		const bumail = Bun.serve({
			port: 0,
			hostname: '127.0.0.1',
			fetch: () =>
				new Response('slow', {
					status: 429,
					headers: {
						'retry-after': new Date(Date.now() + 60_000).toUTCString(),
					},
				}),
		});
		try {
			const mailer = createBumailMailer({
				url: `http://127.0.0.1:${bumail.port}/graphql`,
				key: KEY,
				from: FROM,
			});
			const error = await mailer.send(sampleMessage).then(
				() => null,
				(e: unknown) => e,
			);
			const ms = (error as { retryAfterMs: number }).retryAfterMs;
			expect(ms).toBeGreaterThan(50_000);
			expect(ms).toBeLessThanOrEqual(60_000);
		} finally {
			await bumail.stop(true);
		}
	});

	test('an HTTP 413 is a refusal', async () => {
		const { error } = await sendWith('tooLargeHttp');
		expect(error).toBeInstanceOf(MailRefused);
	});

	test('an unknown key (401) is a refusal, never retried', async () => {
		const { error, attempts } = await sendWith('unauthorized');
		expect(error).toBeInstanceOf(MailRefused);
		expect(error).not.toBeInstanceOf(MailFailure);
		expect((error as MailRefused).message).toContain('service key');
		expect(attempts).toBe(1);
		expect((error as MailRefused).cause).toMatchObject({
			status: 401,
			code: 'UNAUTHENTICATED',
		});
	});

	test('a bare 401 with no body is a refusal', async () => {
		const { error } = await sendWith('bareUnauthorized');
		expect(error).toBeInstanceOf(MailRefused);
		expect((error as MailRefused).cause).toMatchObject({
			status: 401,
			code: null,
		});
	});

	test('FORBIDDEN on a non-401 status is a refusal, the code kept', async () => {
		const { error } = await sendWith('forbidden403');
		expect(error).toBeInstanceOf(MailRefused);
		expect((error as MailRefused).message).toContain('service key');
		expect((error as MailRefused).cause).toMatchObject({
			status: 403,
			code: 'FORBIDDEN',
		});
	});

	test('SEND_SCOPE_REQUIRED (a key without the send scope) is a refusal', async () => {
		const { error, attempts } = await sendWith({ code: 'SEND_SCOPE_REQUIRED' });
		expect(error).toBeInstanceOf(MailRefused);
		expect((error as MailRefused).cause).toMatchObject({
			code: 'SEND_SCOPE_REQUIRED',
		});
		expect(attempts).toBe(1);
	});

	test('withRetry never retries a rejected key', async () => {
		await withBumail(async (bumail) => {
			bumail.faults.push('unauthorized', 'unauthorized', 'unauthorized');
			const mailer = withRetry(
				createBumailMailer({ url: bumail.url, key: KEY, from: FROM }),
				{ attempts: 3 },
			);
			const error = await mailer.send(sampleMessage).then(
				() => null,
				(e: unknown) => e,
			);
			expect(error).toBeInstanceOf(MailRefused);
			expect(bumail.attempts()).toBe(1);
		});
	});

	test('a 503 with no GraphQL body is a failure', async () => {
		const { error } = await sendWith('outage');
		expect(error).toBeInstanceOf(MailFailure);
		expect((error as MailFailure).cause).toMatchObject({
			status: 503,
			code: null,
		});
	});

	test('a 2xx answer with no id is a failure, never a sent message', async () => {
		const { error } = await sendWith('noId');
		expect(error).toBeInstanceOf(MailFailure);
	});

	test('a 2xx answer that is not JSON is a failure', async () => {
		const { error } = await sendWith('notJson');
		expect(error).toBeInstanceOf(MailFailure);
	});

	test('a REFUSED status in the result is a refusal', async () => {
		const { error } = await sendWith('refusedStatus');
		expect(error).toBeInstanceOf(MailRefused);
	});

	test('an unreachable server is a failure with the network error as the cause', async () => {
		const mailer = createBumailMailer({
			url: 'http://127.0.0.1:1/graphql',
			key: KEY,
			from: FROM,
		});
		const error = await mailer.send(sampleMessage).then(
			() => null,
			(e: unknown) => e,
		);
		expect(error).toBeInstanceOf(MailFailure);
		expect((error as MailFailure).message).toBe(
			'send: bumail could not be reached',
		);
	});

	test('a send that takes too long is a failure after timeoutMs', async () => {
		const { error } = await sendWith('hang', 50);
		expect(error).toBeInstanceOf(MailFailure);
		expect((error as MailFailure).message).toContain(
			'did not answer within 50 ms',
		);
	});
});

describe('createBumailMailer, wiring', () => {
	const ok = { url: 'https://mail.acme.test/graphql', key: KEY };
	test.each([
		['no options', undefined],
		['no url', { key: KEY }],
		['a url that is not http', { ...ok, url: 'mail.acme.test' }],
		['an empty key', { ...ok, key: '' }],
		['a key with a line break', { ...ok, key: `${KEY}\n` }],
		['a fetch that is not a function', { ...ok, fetch: 1 }],
		['a timeout of zero', { ...ok, timeoutMs: 0 }],
		['a timeout too long for a timer', { ...ok, timeoutMs: 2 ** 31 }],
		[
			'a default from that is not an address',
			{ ...ok, from: 'not an address' },
		],
	])('%s is a TypeError', (_name, options) => {
		expect(() => createBumailMailer(options as never)).toThrow(TypeError);
	});

	test('an injected fetch is used', async () => {
		const urls: string[] = [];
		const mailer = createBumailMailer({
			...ok,
			from: FROM,
			fetch: async (url) => {
				urls.push(url);
				return Response.json({ data: { sendEmail: { id: 'x1' } } });
			},
		});
		expect(await mailer.send(sampleMessage)).toEqual({ messageId: 'x1' });
		expect(urls).toEqual([ok.url]);
	});
});

async function probeWith(fault: Fault | undefined) {
	return withBumail(async (bumail) => {
		if (fault !== undefined) bumail.faults.push(fault);
		const result = await probeKey({
			url: bumail.url,
			key: KEY,
			timeoutMs: 200,
		});
		return { result, delivered: bumail.delivered.length };
	});
}

describe('probeKey', () => {
	test('a key bumail answers about the message for is valid, and nothing is delivered', async () => {
		const { result, delivered } = await probeWith({
			code: 'SEND_DOMAIN_FORBIDDEN',
		});
		expect(result).toEqual({ status: 'valid', code: 'SEND_DOMAIN_FORBIDDEN' });
		expect(delivered).toBe(0);
	});

	for (const code of ['UNAUTHENTICATED', 'FORBIDDEN', 'SEND_SCOPE_REQUIRED']) {
		test(`${code} is rejected, with its code`, async () => {
			expect((await probeWith({ code })).result).toEqual({
				status: 'rejected',
				code,
			});
		});
	}

	test('a message is accepted: valid, with no code', async () => {
		expect((await probeWith(undefined)).result).toEqual({ status: 'valid' });
	});

	test('a refusal with no bumail code is unreachable, not valid', async () => {
		expect((await probeWith('tooLargeHttp')).result).toEqual({
			status: 'unreachable',
		});
	});

	test('TENANT_SUSPENDED is unreachable', async () => {
		expect((await probeWith({ code: 'TENANT_SUSPENDED' })).result).toEqual({
			status: 'unreachable',
			code: 'TENANT_SUSPENDED',
		});
	});

	test('a fetch throwing a non-Error is unreachable', async () => {
		const result = await probeKey({
			url: 'http://127.0.0.1:1/graphql',
			key: KEY,
			fetch: () => Promise.reject('boom'),
		});
		expect(result).toEqual({ status: 'unreachable' });
	});

	test('a 401 is rejected', async () => {
		expect((await probeWith('bareUnauthorized')).result.status).toBe(
			'rejected',
		);
	});

	for (const code of ['SEND_DOMAIN_UNVERIFIED', 'SEND_DKIM_MISSING']) {
		test(`${code} is its own outcome, scope`, async () => {
			expect((await probeWith({ code })).result).toEqual({
				status: 'scope',
				code,
			});
		});
	}

	test('an outage, a rate limit and a quota are unreachable, never rejected', async () => {
		expect((await probeWith('outage')).result.status).toBe('unreachable');
		expect((await probeWith({ code: 'SEND_RATE_LIMITED' })).result).toEqual({
			status: 'unreachable',
			code: 'SEND_RATE_LIMITED',
		});
		expect((await probeWith({ code: 'SEND_QUOTA_EXCEEDED' })).result).toEqual({
			status: 'unreachable',
			code: 'SEND_QUOTA_EXCEEDED',
		});
	});

	test('a server that does not answer is unreachable', async () => {
		expect((await probeWith('hang')).result.status).toBe('unreachable');
	});

	test('a refused port is unreachable', async () => {
		const result = await probeKey({
			url: 'http://127.0.0.1:1/graphql',
			key: KEY,
		});
		expect(result).toEqual({ status: 'unreachable' });
	});

	test('the result never holds the key or the URL', async () => {
		const { result } = await probeWith({ code: 'UNAUTHENTICATED' });
		expect(JSON.stringify(result)).not.toContain(KEY);
		expect(JSON.stringify(result)).not.toContain('http');
	});

	test('a bad option is a TypeError', async () => {
		await expect(probeKey({ url: 'nope', key: KEY })).rejects.toBeInstanceOf(
			TypeError,
		);
	});
});

describe('answerOf', () => {
	test('reads what bumail answered off a refusal and a failure', async () => {
		const refused = (await sendWith({ code: 'SEND_DOMAIN_UNVERIFIED' })).error;
		expect(answerOf(refused)).toMatchObject({
			status: 200,
			code: 'SEND_DOMAIN_UNVERIFIED',
		});
		const limited = (
			await sendWith({ code: 'SEND_RATE_LIMITED', retryAfter: 2 })
		).error;
		expect(answerOf(limited)?.retryAfterMs).toBe(2000);
		expect(answerOf((await sendWith('outage')).error)?.status).toBe(503);
	});

	test('is undefined when the error holds no answer', async () => {
		expect(answerOf(new Error('x'))).toBeUndefined();
		expect(answerOf(new Error('x', { cause: new Error('y') }))).toBeUndefined();
		expect(
			answerOf(new Error('x', { cause: { status: 500 } })),
		).toBeUndefined();
		expect(answerOf('nope')).toBeUndefined();
		expect(answerOf(undefined)).toBeUndefined();
		const timeout = (await sendWith('hang', 50)).error;
		expect(answerOf(timeout)).toBeUndefined();
	});
});
