import { checkMessage, recipientsOf } from './message';
import type { Mailer, MailMessage, SentMail } from './types';

/** What replaces the value of a hidden token. */
const HIDDEN = '<hidden>';

/**
 * The query names whose value {@link redactTokens} hides by default: `ticket`
 * and `token`, the two a link in a transactional e-mail usually carries.
 */
export const DEFAULT_TOKEN_PARAMS: readonly string[] = ['ticket', 'token'];

const escapeRegExp = (text: string) =>
	text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Hides the value of every `name=value` of a link's query (or fragment) whose
 * name is in `names`, as `?ticket=abc&next=/` becomes `?ticket=<hidden>&next=/`.
 * A value runs to the next `&`, white space, quote, `<`, `>` or `)`. The name
 * is matched whole and without regard to case: `csrf_token` is not `token`.
 *
 * A link's token is a credential: printed outside development, it leaks into
 * logs read by more than the developer.
 */
export function redactTokens(
	text: string,
	names: readonly string[] = DEFAULT_TOKEN_PARAMS,
): string {
	if (names.length === 0) return text;
	const pattern = new RegExp(
		`([?&#](?:${names.map(escapeRegExp).join('|')})=)[^\\s&"'<>)]+`,
		'gi',
	);
	return text.replace(pattern, `$1${HIDDEN}`);
}

/** Options of {@link createConsoleMailer}. */
export interface ConsoleMailerOptions {
	/** Where a mail is printed, one call per mail. Default `console.log`. */
	readonly log?: (line: string) => void;
	/**
	 * Print the tokens of links as they are. Default: `true` when
	 * `NODE_ENV` is `development`, `false` anywhere else (production, test,
	 * unset), so a token reaches a log only on a developer's machine.
	 */
	readonly revealTokens?: boolean;
	/** The query names {@link redactTokens} hides. Default {@link DEFAULT_TOKEN_PARAMS}. */
	readonly tokenParams?: readonly string[];
}

/** `NODE_ENV`, read where a `process` exists; this entry point imports no Node built-in. */
function nodeEnv(): string | undefined {
	const host = globalThis as {
		process?: { env?: Record<string, string | undefined> };
	};
	return host.process?.env?.NODE_ENV;
}

/**
 * A mailer that sends nothing: it prints each mail's recipients, subject and
 * text, for development without an SMTP server, and answers `console-1`,
 * `console-2`, … It refuses what every transport refuses, so a mistake shows
 * in development rather than in production.
 *
 * The tokens of links in the text are replaced by `<hidden>` unless
 * `revealTokens` is true, which is the default under `NODE_ENV=development`.
 */
export function createConsoleMailer(
	options: ConsoleMailerOptions = {},
): Mailer {
	const log = options.log ?? ((line: string) => console.log(line));
	const names = options.tokenParams ?? DEFAULT_TOKEN_PARAMS;
	let sent = 0;
	return {
		async send(message: MailMessage): Promise<SentMail> {
			checkMessage(message);
			const reveal = options.revealTokens ?? nodeEnv() === 'development';
			const text = reveal ? message.text : redactTokens(message.text, names);
			sent += 1;
			log(
				`[mail] to ${recipientsOf(message).join(', ')}: ${message.subject}\n${text}`,
			);
			return { messageId: `console-${sent}` };
		},
	};
}
