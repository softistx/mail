import { MailRefused } from '@softistx/mail';
import { answerOf, KEY_REFUSED_CODES, REFUSED_CODES } from './answer';
import { type BumailMailerOptions, createBumailMailer } from './index';

/** What `probeKey` takes: where bumail is and the key to prove. */
export interface ProbeKeyOptions {
	/** The URL of bumail's GraphQL endpoint, as for `createBumailMailer`. */
	readonly url: string;
	/** The service key to prove. */
	readonly key: string;
	/** Default the global `fetch`. For a proxy, or a test. */
	readonly fetch?: BumailMailerOptions['fetch'];
	/** How long the probe may take before bumail counts as unreachable. Default `10000`. */
	readonly timeoutMs?: number;
}

/**
 * What `probeKey` resolves to. It holds a status and bumail's `code`, never a
 * message, a cause or the key, so it can be logged as is.
 *
 * - `valid`: bumail read the key and refused the probe message itself, as it
 *   does for the probe's sender (`SEND_DOMAIN_FORBIDDEN`). A refusal with no
 *   bumail code (a proxy's 413) is `unreachable`.
 * - `rejected`: the key or its account is refused (a 401, `UNAUTHENTICATED`,
 *   `FORBIDDEN`, `SEND_SCOPE_REQUIRED`). Refuse to boot.
 * - `scope`: the key works but its sending domain is not ready
 *   (`SEND_DOMAIN_UNVERIFIED`, `SEND_DKIM_MISSING`). Warn, and fix the domain.
 * - `unreachable`: bumail did not answer, or answered with an outage, a rate
 *   limit, a quota or a suspension. Warn only: the key is not known to be wrong.
 */
export type ProbeKeyResult =
	| { readonly status: 'valid'; readonly code?: string }
	| { readonly status: 'rejected'; readonly code?: string }
	| { readonly status: 'scope'; readonly code?: string }
	| { readonly status: 'unreachable'; readonly code?: string };

/** The codes that say the key works but the sending domain is not ready. */
const SCOPE_CODES: ReadonlySet<string> = new Set([
	'SEND_DOMAIN_UNVERIFIED',
	'SEND_DKIM_MISSING',
]);

/**
 * Proves a service key against bumail without delivering anything: it sends
 * one message from `invalid.example`, a domain bumail never lets a key use, so
 * a good key is refused for the message and a bad one for itself. Resolves, it
 * does not throw for an answer; a bad option is a `TypeError`, as for
 * `createBumailMailer`.
 *
 * ```ts
 * const probe = await probeKey({ url, key });
 * if (probe.status === 'rejected') throw new Error(`bumail key refused (${probe.code})`);
 * if (probe.status !== 'valid') console.warn('bumail key not proven:', probe);
 * ```
 */
export async function probeKey(
	options: ProbeKeyOptions,
): Promise<ProbeKeyResult> {
	const mailer = createBumailMailer({
		url: options?.url,
		key: options?.key,
		from: 'probe@invalid.example',
		timeoutMs: options?.timeoutMs ?? 10_000,
		...(options?.fetch === undefined ? {} : { fetch: options.fetch }),
	});
	try {
		await mailer.send({
			to: 'probe@invalid.example',
			subject: 'Key probe',
			text: 'Key probe.',
			html: '<p>Key probe.</p>',
		});
		return { status: 'valid' };
	} catch (error) {
		const answer = answerOf(error);
		const code = answer?.code ?? undefined;
		const withCode = code === undefined ? {} : { code };
		if (error instanceof MailRefused) {
			if (
				answer !== undefined &&
				(answer.status === 401 ||
					(code !== undefined && KEY_REFUSED_CODES.has(code)))
			) {
				return { status: 'rejected', ...withCode };
			}
			if (code !== undefined && SCOPE_CODES.has(code)) {
				return { status: 'scope', ...withCode };
			}
			// Only bumail's own refusal of the probe message proves the key was
			// read; a refusal with no code (a 413 from a proxy) proves nothing.
			if (code !== undefined && REFUSED_CODES.has(code)) {
				return { status: 'valid', ...withCode };
			}
		}
		// A MailFailure (an outage, a rate limit, a quota, a suspension), or a
		// refusal bumail gave no code for: the key is not known to be wrong.
		return { status: 'unreachable', ...withCode };
	}
}
