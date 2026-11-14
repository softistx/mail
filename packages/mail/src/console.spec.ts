import { describe, expect, it } from 'bun:test';
import { createConsoleMailer, redactTokens } from './console';
import { MailRefused } from './errors';
import type { MailMessage } from './types';

const message: MailMessage = {
	to: [{ name: 'Ada', address: 'ada@example.test' }, 'bob@example.test'],
	subject: 'Verify your e-mail',
	html: '<a href="https://app.test/verify?ticket=SECRET">Verify</a>',
	text: 'Open https://app.test/verify?ticket=SECRET&next=%2Fhome now',
};

const capture = () => {
	const lines: string[] = [];
	return { lines, log: (line: string) => lines.push(line) };
};

describe('redactTokens', () => {
	it('replaces the value of a ticket or token query value, keeping the rest', () => {
		expect(redactTokens('a https://x.test/p?ticket=abc&next=%2F b')).toBe(
			'a https://x.test/p?ticket=<hidden>&next=%2F b',
		);
		expect(redactTokens('https://x.test/?a=1&token=abc.def-ghi')).toBe(
			'https://x.test/?a=1&token=<hidden>',
		);
		expect(redactTokens('https://x.test/#token=abc')).toBe(
			'https://x.test/#token=<hidden>',
		);
	});

	it('stops at the end of a link in prose, markup and parentheses', () => {
		expect(
			redactTokens('(https://x.test/?ticket=abc) "?ticket=d" <?ticket=e>'),
		).toBe(
			'(https://x.test/?ticket=<hidden>) "?ticket=<hidden>" <?ticket=<hidden>>',
		);
	});

	it('takes the names to hide, and leaves the others alone', () => {
		expect(redactTokens('?code=1&ticket=2', ['code'])).toBe(
			'?code=<hidden>&ticket=2',
		);
		expect(redactTokens('?a.b=1', ['a.b'])).toBe('?a.b=<hidden>');
		expect(redactTokens('?axb=1', ['a.b'])).toBe('?axb=1');
	});

	it('does not touch a name that merely ends with one of the names', () => {
		expect(redactTokens('?csrf_token=1')).toBe('?csrf_token=1');
	});
});

describe('createConsoleMailer', () => {
	it('prints the recipients, the subject and the text, and answers an id', async () => {
		const { lines, log } = capture();
		const mailer = createConsoleMailer({ log, revealTokens: true });

		const first = await mailer.send(message);
		const second = await mailer.send(message);

		expect(first.messageId).toBe('console-1');
		expect(second.messageId).toBe('console-2');
		expect(lines[0]).toBe(
			`[mail] to ada@example.test, bob@example.test: Verify your e-mail\n${message.text}`,
		);
	});

	it('hides the token of a link unless told to reveal it', async () => {
		const { lines, log } = capture();
		await createConsoleMailer({ log, revealTokens: false }).send(message);

		expect(lines[0]).toContain('?ticket=<hidden>&next=%2Fhome');
		expect(lines[0]).not.toContain('SECRET');
	});

	it('reveals tokens by default under NODE_ENV=development only', async () => {
		const before = process.env.NODE_ENV;
		try {
			process.env.NODE_ENV = 'development';
			const dev = capture();
			await createConsoleMailer({ log: dev.log }).send(message);
			expect(dev.lines[0]).toContain('SECRET');

			for (const env of ['production', 'test', undefined]) {
				if (env === undefined) delete process.env.NODE_ENV;
				else process.env.NODE_ENV = env;
				const other = capture();
				await createConsoleMailer({ log: other.log }).send(message);
				expect(other.lines[0]).not.toContain('SECRET');
			}
		} finally {
			if (before === undefined) delete process.env.NODE_ENV;
			else process.env.NODE_ENV = before;
		}
	});

	it('hides the names it was given', async () => {
		const { lines, log } = capture();
		await createConsoleMailer({ log, tokenParams: ['code'] }).send({
			...message,
			text: 'https://x.test/?code=123&ticket=abc',
		});

		expect(lines[0]).toContain('?code=<hidden>&ticket=abc');
	});

	it('refuses what every transport refuses, and prints nothing', async () => {
		const { lines, log } = capture();
		const mailer = createConsoleMailer({ log });

		await expect(
			mailer.send({ ...message, to: 'nope' }),
		).rejects.toBeInstanceOf(MailRefused);
		expect(lines).toEqual([]);
	});
});
