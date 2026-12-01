import type { Address } from '@softistx/mail';
import { checkMessage } from '@softistx/mail';

export interface ResendMailerOptions {
	/** The API key, `re_…`. */
	readonly apiKey: string;
	/** The sender of a message that names none. Without it, such a message is refused. */
	readonly from?: Address;
	/** Default `https://api.resend.com`. */
	readonly baseUrl?: string;
	/** Default the global `fetch`. For a proxy, or a test. */
	readonly fetch?: (url: string, init: RequestInit) => Promise<Response>;
	/** How long a send may take before it fails. Default `30000`. */
	readonly timeoutMs?: number;
}

/** The largest delay a timer takes, 2³¹ − 1 ms — about 24.8 days. */
const MAX_TIMEOUT_MS = 2_147_483_647;

export function checkOptions(options: ResendMailerOptions): void {
	if (typeof options !== 'object' || options === null) {
		throw new TypeError(
			'createResendMailer: options must be an object, as { apiKey }',
		);
	}
	if (typeof options.apiKey !== 'string' || options.apiKey.trim() === '') {
		throw new TypeError(
			'createResendMailer: apiKey must be a Resend API key — is the environment variable set?',
		);
	}
	if (/\s/.test(options.apiKey)) {
		// A key read from a file often keeps its final line break; `fetch`
		// would then refuse the header at every send, as an outage.
		throw new TypeError(
			'createResendMailer: apiKey holds whitespace — trim the value it was read from',
		);
	}
	if (
		options.baseUrl !== undefined &&
		(typeof options.baseUrl !== 'string' ||
			!/^https?:\/\/[^/]/.test(options.baseUrl))
	) {
		throw new TypeError(
			'createResendMailer: baseUrl must be an http: or https: URL',
		);
	}
	if (options.fetch !== undefined && typeof options.fetch !== 'function') {
		throw new TypeError('createResendMailer: fetch must be a function');
	}
	if (
		options.timeoutMs !== undefined &&
		!(Number.isInteger(options.timeoutMs) && options.timeoutMs > 0)
	) {
		throw new TypeError(
			'createResendMailer: timeoutMs must be a positive integer',
		);
	}
	if (options.timeoutMs !== undefined && options.timeoutMs > MAX_TIMEOUT_MS) {
		// A timer's delay is a signed 32-bit integer: above it, the runtime
		// fires at once, and every send would time out.
		throw new TypeError(
			`createResendMailer: timeoutMs must be at most ${MAX_TIMEOUT_MS} — a longer timer fires at once`,
		);
	}
	if (options.from !== undefined) {
		try {
			checkMessage({ to: options.from, subject: '', html: '', text: '' });
		} catch {
			throw new TypeError(
				'createResendMailer: from must be an e-mail address, as noreply@example.com or { name, address }',
			);
		}
	}
}
