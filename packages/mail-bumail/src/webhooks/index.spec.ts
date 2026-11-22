import { describe, expect, test } from 'bun:test';
import { MailWebhookRefused } from '@softistx/mail';
import {
	createBumailWebhook,
	type InboundEmail,
	parseInboundEmail,
} from './index';

const SECRET = `whsec_${btoa('0123456789abcdef0123456789abcdef')}`;
const OLD_SECRET = `whsec_${btoa('fedcba9876543210fedcba9876543210')}`;

async function signature(secret: string, id: string, ts: string, body: string) {
	const key = await crypto.subtle.importKey(
		'raw',
		Uint8Array.from(atob(secret.slice(6)), (c) => c.charCodeAt(0)),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign'],
	);
	const signed = await crypto.subtle.sign(
		'HMAC',
		key,
		new TextEncoder().encode(`${id}.${ts}.${body}`),
	);
	return btoa(String.fromCharCode(...new Uint8Array(signed)));
}

const now = () => String(Math.floor(Date.now() / 1000));

/** A request signed as bumail signs it (Standard Webhooks). */
async function signed(
	payload: unknown,
	options: { secrets?: string[]; ts?: string; id?: string; body?: string } = {},
) {
	const body = options.body ?? JSON.stringify(payload);
	const id = options.id ?? 'evt_01';
	const ts = options.ts ?? now();
	const sigs = await Promise.all(
		(options.secrets ?? [SECRET]).map(
			async (secret) => `v1,${await signature(secret, id, ts, body)}`,
		),
	);
	return {
		headers: {
			'webhook-id': id,
			'webhook-timestamp': ts,
			'webhook-signature': sigs.join(' '),
		},
		body,
	};
}

const outbound = (type: string, data: Record<string, unknown> = {}) => ({
	type,
	timestamp: '2026-11-20T10:00:00.000Z',
	data: {
		sendId: 'send_1',
		messageId: '<send_1@bumail.test>',
		from: 'noreply@acme.test',
		to: 'ada@example.com',
		attempt: 1,
		route: 'mx',
		reply: { code: 250, enhanced: '2.0.0', text: 'ok' },
		...data,
	},
});

const webhook = createBumailWebhook({ secret: SECRET });

const refusal = (work: Promise<unknown>) =>
	work.then(
		() => null,
		(e: unknown) => e as MailWebhookRefused,
	);

describe('verify, the events', () => {
	test('email.delivered is delivered, with the send id as messageId', async () => {
		const payload = outbound('email.delivered');
		const event = await webhook.verify(await signed(payload));
		expect(event).toEqual({
			type: 'delivered',
			messageId: 'send_1',
			recipient: 'ada@example.com',
			timestamp: new Date('2026-11-20T10:00:00.000Z'),
			tags: {},
			raw: payload,
		});
	});

	test('email.deferred is delayed', async () => {
		const event = await webhook.verify(
			await signed(
				outbound('email.deferred', {
					nextAttemptAt: '2026-11-20T10:05:00.000Z',
					reply: { code: 451, text: 'try later' },
				}),
			),
		);
		expect(event?.type).toBe('delayed');
		expect(event?.messageId).toBe('send_1');
	});

	test('email.bounced is bounced, hard or soft', async () => {
		const hard = await webhook.verify(
			await signed(
				outbound('email.bounced', {
					bounce: { type: 'hard', diagnostic: '550' },
				}),
			),
		);
		expect(hard).toMatchObject({ type: 'bounced', bounceType: 'hard' });
		const soft = await webhook.verify(
			await signed(outbound('email.bounced', { bounce: { type: 'soft' } })),
		);
		expect(soft).toMatchObject({ type: 'bounced', bounceType: 'soft' });
	});

	test('a bounce with no or an unknown type is soft, never assumed permanent', async () => {
		for (const bounce of [undefined, { type: 'weird' }]) {
			const event = await webhook.verify(
				await signed(outbound('email.bounced', { bounce })),
			);
			expect(event).toMatchObject({ type: 'bounced', bounceType: 'soft' });
		}
	});

	test('email.received and any unknown type answer null', async () => {
		expect(await webhook.verify(await signed(inboundPayload()))).toBeNull();
		expect(
			await webhook.verify(await signed(outbound('email.future'))),
		).toBeNull();
		expect(
			await webhook.verify(await signed(outbound('domain.verified'))),
		).toBeNull();
	});

	test('a payload too malformed to trust answers null', async () => {
		for (const payload of [
			outbound('email.delivered', { sendId: undefined }),
			outbound('email.delivered', { to: undefined }),
			{ ...outbound('email.delivered'), timestamp: 'not a date' },
			{ type: 'email.delivered' },
			[],
		]) {
			expect(await webhook.verify(await signed(payload))).toBeNull();
		}
	});

	test('reads a Request, with the raw body', async () => {
		const { headers, body } = await signed(outbound('email.delivered'));
		const event = await webhook.verify(
			new Request('https://app.acme.test/hook', {
				method: 'POST',
				headers,
				body,
			}),
		);
		expect(event?.type).toBe('delivered');
	});
});

describe('verify, the signature', () => {
	test('a body changed after signing is INVALID_SIGNATURE', async () => {
		const request = await signed(outbound('email.delivered'));
		const error = await refusal(
			webhook.verify({ ...request, body: `${request.body} ` }),
		);
		expect(error).toBeInstanceOf(MailWebhookRefused);
		expect(error?.code).toBe('INVALID_SIGNATURE');
	});

	test('another secret is INVALID_SIGNATURE', async () => {
		const request = await signed(outbound('email.delivered'), {
			secrets: [OLD_SECRET],
		});
		expect((await refusal(webhook.verify(request)))?.code).toBe(
			'INVALID_SIGNATURE',
		);
	});

	test('a missing header is INVALID_SIGNATURE', async () => {
		const { headers, body } = await signed(outbound('email.delivered'));
		for (const name of Object.keys(headers)) {
			const { [name as keyof typeof headers]: _gone, ...rest } = headers;
			const error = await refusal(webhook.verify({ headers: rest, body }));
			expect(error?.code).toBe('INVALID_SIGNATURE');
		}
	});

	test('a timestamp that is not seconds is INVALID_SIGNATURE', async () => {
		const request = await signed(outbound('email.delivered'), {
			ts: 'yesterday',
		});
		expect((await refusal(webhook.verify(request)))?.code).toBe(
			'INVALID_SIGNATURE',
		);
	});

	test('a stale timestamp, signed correctly, is EXPIRED_TIMESTAMP', async () => {
		const ts = String(Math.floor(Date.now() / 1000) - 3600);
		const request = await signed(outbound('email.delivered'), { ts });
		expect((await refusal(webhook.verify(request)))?.code).toBe(
			'EXPIRED_TIMESTAMP',
		);
	});

	test('a timestamp in the future beyond the tolerance is EXPIRED_TIMESTAMP', async () => {
		const ts = String(Math.floor(Date.now() / 1000) + 3600);
		const request = await signed(outbound('email.delivered'), { ts });
		expect((await refusal(webhook.verify(request)))?.code).toBe(
			'EXPIRED_TIMESTAMP',
		);
	});

	test('toleranceMs widens the window', async () => {
		const wide = createBumailWebhook({
			secret: SECRET,
			toleranceMs: 2 * 3600_000,
		});
		const ts = String(Math.floor(Date.now() / 1000) - 3600);
		const event = await wide.verify(
			await signed(outbound('email.delivered'), { ts }),
		);
		expect(event?.type).toBe('delivered');
	});

	test('a signed body that is not JSON is INVALID_SIGNATURE', async () => {
		const request = await signed(null, { body: 'not json' });
		expect((await refusal(webhook.verify(request)))?.code).toBe(
			'INVALID_SIGNATURE',
		);
	});

	test('no message names a secret or a signature', async () => {
		const request = await signed(outbound('email.delivered'), {
			secrets: [OLD_SECRET],
		});
		const error = await refusal(webhook.verify(request));
		expect(error?.message).not.toContain(request.headers['webhook-signature']);
		expect(error?.message).not.toContain(SECRET);
	});

	test('header names are read case-insensitively, an array answers its first value', async () => {
		const { headers, body } = await signed(outbound('email.delivered'));
		const event = await webhook.verify({
			headers: {
				'Webhook-Id': [headers['webhook-id']],
				'WEBHOOK-TIMESTAMP': headers['webhook-timestamp'],
				'Webhook-Signature': headers['webhook-signature'],
			},
			body,
		});
		expect(event?.type).toBe('delivered');
	});

	test('a request that is neither a Request nor { headers, body } is a TypeError', async () => {
		for (const request of [null, 'x', {}, { headers: {}, body: 1 }]) {
			const error = await webhook.verify(request as never).then(
				() => null,
				(e: unknown) => e,
			);
			expect(error).toBeInstanceOf(TypeError);
		}
	});
});

describe('a Request whose body was already read', () => {
	test('is a TypeError naming the cause, not a signature refusal', async () => {
		const { headers, body } = await signed(outbound('email.delivered'));
		const request = new Request('https://app.acme.test/hook', {
			method: 'POST',
			headers,
			body,
		});
		await request.text();
		const error = await webhook.verify(request).then(
			() => null,
			(e: unknown) => e,
		);
		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toContain('already read');
	});
});

describe('rotated secrets', () => {
	const rotating = createBumailWebhook({ secret: [SECRET, OLD_SECRET] });

	test('a request signed by either secret verifies', async () => {
		for (const secret of [SECRET, OLD_SECRET]) {
			const event = await rotating.verify(
				await signed(outbound('email.delivered'), { secrets: [secret] }),
			);
			expect(event?.type).toBe('delivered');
		}
	});

	test('a header carrying both signatures verifies, even with the first unknown', async () => {
		const unknown = `whsec_${btoa('zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz')}`;
		const request = await signed(outbound('email.delivered'), {
			secrets: [unknown, OLD_SECRET],
		});
		expect((await rotating.verify(request))?.type).toBe('delivered');
		// the single-secret verifier does not know the second one.
		expect((await refusal(webhook.verify(request)))?.code).toBe(
			'INVALID_SIGNATURE',
		);
	});

	test('a retired secret no longer verifies', async () => {
		const request = await signed(outbound('email.delivered'), {
			secrets: [OLD_SECRET],
		});
		expect((await refusal(webhook.verify(request)))?.code).toBe(
			'INVALID_SIGNATURE',
		);
	});
});

describe('inbound', () => {
	test('verifyInbound answers the typed InboundEmail of email.received', async () => {
		const email = await webhook.verifyInbound(await signed(inboundPayload()));
		expect(email).toEqual({
			messageId: 'in_1',
			receivedAt: new Date('2026-11-20T09:59:00.000Z'),
			envelope: { from: 'ada@example.com', to: 'support@acme.test' },
			matched: { kind: 'alias', address: 'support@acme.test' },
			headers: [
				['From', 'Ada <ada@example.com>'],
				['Subject', 'Help'],
			],
			subject: 'Help',
			text: 'Hello',
			html: null,
			truncated: true,
			attachments: [
				{
					filename: 'a.pdf',
					contentType: 'application/pdf',
					size: 12,
					url: 'https://app.acme.test/inbound/tok1',
				},
			],
			raw: { url: 'https://app.acme.test/inbound/tok2', size: 999 },
			urlsExpireAt: new Date('2026-11-27T09:59:00.000Z'),
		} satisfies InboundEmail);
	});

	test('verifyInbound is null for an outbound event, and verifies the signature first', async () => {
		expect(
			await webhook.verifyInbound(await signed(outbound('email.delivered'))),
		).toBeNull();
		const request = await signed(inboundPayload(), { secrets: [OLD_SECRET] });
		expect((await refusal(webhook.verifyInbound(request)))?.code).toBe(
			'INVALID_SIGNATURE',
		);
	});

	test('an attachment the part does not name is read, with an empty filename', async () => {
		const payload = inboundPayload() as { data: Record<string, unknown> };
		payload.data.attachments = [
			{
				filename: null,
				contentType: 'application/octet-stream',
				size: 7,
				url: 'https://app.acme.test/inbound/tok3',
			},
		];
		const email = await webhook.verifyInbound(await signed(payload));
		expect(email?.attachments).toEqual([
			{
				filename: '',
				contentType: 'application/octet-stream',
				size: 7,
				url: 'https://app.acme.test/inbound/tok3',
			},
		]);
		// A part with no `filename` key at all reads the same.
		payload.data.attachments = [
			{ contentType: 'text/plain', size: 1, url: 'https://app.acme.test/t' },
		];
		expect(parseInboundEmail(payload)?.attachments[0]?.filename).toBe('');
	});

	test('a bounce, whose envelope sender is the null reverse-path, keeps from empty', async () => {
		const payload = inboundPayload() as { data: Record<string, unknown> };
		payload.data.envelope = { from: '', to: 'support@acme.test' };
		const email = await webhook.verifyInbound(await signed(payload));
		expect(email?.envelope).toEqual({ from: '', to: 'support@acme.test' });
	});

	test('parseInboundEmail still refuses a wrong filename, envelope sender or recipient', () => {
		const payloadWith = (change: (data: Record<string, unknown>) => void) => {
			const payload = inboundPayload() as { data: Record<string, unknown> };
			change(payload.data);
			return payload;
		};
		const file = {
			contentType: 'text/plain',
			size: 1,
			url: 'https://app.acme.test/t',
		};
		for (const filename of [42, {}, ['a.txt']]) {
			expect(
				parseInboundEmail(
					payloadWith((data) => {
						data.attachments = [{ ...file, filename }];
					}),
				),
			).toBeNull();
		}
		for (const envelope of [
			{ to: 'support@acme.test' },
			{ from: null, to: 'support@acme.test' },
			{ from: 42, to: 'support@acme.test' },
			{ from: 'ada@example.com', to: '' },
			{ from: '', to: '' },
		]) {
			expect(
				parseInboundEmail(
					payloadWith((data) => {
						data.envelope = envelope;
					}),
				),
			).toBeNull();
		}
	});

	test('parseInboundEmail is null for a payload missing what an inbound e-mail has', () => {
		expect(parseInboundEmail(null)).toBeNull();
		expect(parseInboundEmail(outbound('email.delivered'))).toBeNull();
		for (const key of [
			'messageId',
			'receivedAt',
			'envelope',
			'matched',
			'raw',
		]) {
			const payload = inboundPayload() as { data: Record<string, unknown> };
			delete payload.data[key];
			expect(parseInboundEmail(payload)).toBeNull();
		}
		const badFile = inboundPayload() as { data: Record<string, unknown> };
		badFile.data.attachments = [{ filename: 'x' }];
		expect(parseInboundEmail(badFile)).toBeNull();
	});
});

describe('createBumailWebhook, wiring', () => {
	test.each([
		['no options', undefined],
		['no secret', {}],
		['an empty secret', { secret: '' }],
		['a secret without whsec_', { secret: btoa('0123456789abcdef') }],
		['a secret that is not base64', { secret: 'whsec_***' }],
		['an empty list', { secret: [] }],
		['a list holding a bad secret', { secret: [SECRET, 'nope'] }],
		['a zero tolerance', { secret: SECRET, toleranceMs: 0 }],
	])('%s is a TypeError', (_name, options) => {
		expect(() => createBumailWebhook(options as never)).toThrow(TypeError);
	});
});

function inboundPayload() {
	return {
		type: 'email.received',
		timestamp: '2026-11-20T10:00:00.000Z',
		data: {
			messageId: 'in_1',
			receivedAt: '2026-11-20T09:59:00.000Z',
			envelope: { from: 'ada@example.com', to: 'support@acme.test' },
			matched: { kind: 'alias', address: 'support@acme.test' },
			headers: [
				['From', 'Ada <ada@example.com>'],
				['Subject', 'Help'],
				['Broken'],
			],
			subject: 'Help',
			text: 'Hello',
			truncated: true,
			attachments: [
				{
					filename: 'a.pdf',
					contentType: 'application/pdf',
					size: 12,
					url: 'https://app.acme.test/inbound/tok1',
				},
			],
			raw: { url: 'https://app.acme.test/inbound/tok2', size: 999 },
			urlsExpireAt: '2026-11-27T09:59:00.000Z',
		},
	};
}
