import { describe, expect, it } from 'bun:test';
import { MailFailure, MailRefused } from './errors';
import { createMemoryMailer } from './memory';
import { probeMailer } from './probe';
import type { Mailer } from './types';

const SECRET = 'bumail_sk_live_s3cr3t';
const URL_SECRET = 'https://user:pass@mail.example.test/graphql?key=s3cr3t';

function throwing(error: unknown): Mailer {
	return {
		send: () => Promise.reject(error),
	};
}

describe('probeMailer', () => {
	it('resolves ok with the message id and sends one fixed message', async () => {
		const mailer = createMemoryMailer();
		const result = await probeMailer(mailer, {
			to: 'ops@example.com',
			from: 'noreply@example.com',
			idempotencyKey: 'probe-1',
		});
		expect(result.ok).toBe(true);
		expect(mailer.sent).toHaveLength(1);
		expect(mailer.sent[0]?.subject).toBe('Mail transport test');
		expect(mailer.sent[0]?.idempotencyKey).toBe('probe-1');
	});

	it('resolves refused with the code for a MailRefused', async () => {
		const result = await probeMailer(throwing(new MailRefused('nope')), {
			to: 'ops@example.com',
		});
		expect(result).toEqual({
			ok: false,
			kind: 'refused',
			code: 'MAIL_REFUSED',
		});
	});

	it('carries the transportCode of the error, and none when it has no transportCode or an unsafe one', async () => {
		expect(
			await probeMailer(
				throwing(new MailRefused('nope', { transportCode: 'HTTP_413' })),
				{ to: 'ops@example.com' },
			),
		).toMatchObject({ kind: 'refused', transportCode: 'HTTP_413' });
		expect(
			await probeMailer(
				throwing(new MailFailure('down', { transportCode: 'ECONNECTION' })),
				{ to: 'ops@example.com' },
			),
		).toMatchObject({ kind: 'failed', transportCode: 'ECONNECTION' });
		for (const unsafe of ['a@b.test', 'https://x.test/k', 'x'.repeat(65), '']) {
			const result = await probeMailer(
				throwing(new MailRefused('nope', { transportCode: unsafe })),
				{ to: 'ops@example.com' },
			);
			expect(result).not.toHaveProperty('transportCode');
		}
	});

	it('re-validates a transportCode set on the error after it was built', async () => {
		const forged = Object.defineProperty(
			new MailRefused('x'),
			'transportCode',
			{
				value: 'a@b.test',
			},
		);
		const result = await probeMailer(throwing(forged), {
			to: 'ops@example.com',
		});
		expect(result).not.toHaveProperty('transportCode');
	});

	it('resolves failed with the code and retryAfterMs for a MailFailure', async () => {
		const limited = Object.assign(new MailFailure('slow down'), {
			retryAfterMs: 1500,
		});
		expect(
			await probeMailer(throwing(limited), { to: 'ops@example.com' }),
		).toEqual({
			ok: false,
			kind: 'failed',
			code: 'MAIL_FAILED',
			retryAfterMs: 1500,
		});
		expect(
			await probeMailer(throwing(new MailFailure('down')), {
				to: 'ops@example.com',
			}),
		).toEqual({
			ok: false,
			kind: 'failed',
			code: 'MAIL_FAILED',
			retryAfterMs: null,
		});
	});

	it("surfaces the transport's own code when the cause carries one", async () => {
		const refused = new MailRefused('nope', {
			cause: Object.assign(new Error('x'), { code: 'SEND_DOMAIN_UNVERIFIED' }),
		});
		expect(
			await probeMailer(throwing(refused), { to: 'ops@example.com' }),
		).toEqual({
			ok: false,
			kind: 'refused',
			code: 'MAIL_REFUSED',
			transportCode: 'SEND_DOMAIN_UNVERIFIED',
		});
		const failed = new MailFailure('down', {
			cause: { code: 'SEND_QUOTA_EXCEEDED' },
		});
		expect(
			await probeMailer(throwing(failed), { to: 'ops@example.com' }),
		).toMatchObject({ kind: 'failed', transportCode: 'SEND_QUOTA_EXCEEDED' });
	});

	it('leaves out a cause code that is not an identifier', async () => {
		const result = await probeMailer(
			throwing(
				new MailRefused('nope', { cause: { code: `key ${SECRET} for a@b.c` } }),
			),
			{ to: 'ops@example.com' },
		);
		expect(result).not.toHaveProperty('transportCode');
		const none = await probeMailer(
			throwing(new MailRefused('nope', { cause: { code: null } })),
			{ to: 'ops@example.com' },
		);
		expect(none).not.toHaveProperty('transportCode');
	});

	it('leaves out a non-object cause and a 65-character code, keeps a lowercase code', async () => {
		for (const cause of [
			'SEND_REFUSED',
			42,
			undefined,
			{ code: `A${'B'.repeat(64)}` },
		]) {
			const result = await probeMailer(
				throwing(new MailRefused('nope', { cause })),
				{ to: 'ops@example.com' },
			);
			expect(result).not.toHaveProperty('transportCode');
		}
		const edge = await probeMailer(
			throwing(
				new MailRefused('nope', { cause: { code: `A${'B'.repeat(63)}` } }),
			),
			{ to: 'ops@example.com' },
		);
		expect(edge).toHaveProperty('transportCode');
		const lower = await probeMailer(
			throwing(new MailRefused('nope', { cause: { code: 'send_refused' } })),
			{ to: 'ops@example.com' },
		);
		expect(lower).toHaveProperty('transportCode', 'send_refused');
	});

	it('rethrows any other error', async () => {
		const bug = new TypeError('bug');
		const error = await probeMailer(throwing(bug), {
			to: 'ops@example.com',
		}).then(
			() => undefined,
			(e: unknown) => e,
		);
		expect(error).toBe(bug);
	});

	it('never lets a key, an address or a URL reach the result', async () => {
		const leaky = (error: Error) =>
			probeMailer(throwing(error), { to: 'ops@example.com' });
		const refused = await leaky(
			new MailRefused(`key ${SECRET} at ${URL_SECRET}`, {
				cause: { key: SECRET, url: URL_SECRET },
			}),
		);
		const failed = await leaky(
			new MailFailure(`key ${SECRET} at ${URL_SECRET}`, {
				cause: new Error(URL_SECRET),
			}),
		);
		for (const result of [refused, failed]) {
			const text = JSON.stringify(result);
			expect(text).not.toContain('s3cr3t');
			expect(text).not.toContain('http');
			expect(text).not.toContain('ops@example.com');
		}
	});
});
