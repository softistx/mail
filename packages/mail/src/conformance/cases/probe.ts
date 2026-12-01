import { MAIL_TRANSPORT_CODE_PATTERN } from '../../errors';
import { probeMailer } from '../../probe';
import { check, nothingDelivered } from '../assert';
import type { MailerCase } from '../types';

const to = 'probe@example.test';
const from = 'noreply@example.test';

/**
 * What `probeMailer` must see of a transport: a send that works resolves
 * `ok`, and a refusal or an outage reaches it as `MailRefused` or `MailFailure`
 * with its code, never as a throw, so a `mail:probe` script can tell them apart.
 */
export const probeCases: readonly MailerCase[] = [
	{
		id: 'probe.delivers',
		title: 'probeMailer resolves ok and the receiving end gets one message',
		async run(context) {
			const result = await probeMailer(context.mailer, { to, from });
			check(result.ok, 'probeMailer must resolve ok on a working transport');
			check(
				(await context.delivered()).length === 1,
				'probeMailer must deliver exactly one message',
			);
		},
	},
	{
		id: 'probe.refusal',
		title: 'a refusal resolves probeMailer as refused with MAIL_REFUSED',
		needs: 'faults',
		async run(context) {
			const faults = context.faults;
			check(faults !== null, 'faults are required');
			await faults.failNext('refusal');
			const result = await probeMailer(context.mailer, { to, from });
			check(
				!result.ok &&
					result.kind === 'refused' &&
					result.code === 'MAIL_REFUSED',
				'a refusal must resolve probeMailer as { kind: "refused", code: "MAIL_REFUSED" }',
			);
			await nothingDelivered(context, 'the message was refused');
		},
	},
	{
		id: 'probe.outage',
		title: 'an outage resolves probeMailer as failed with MAIL_FAILED',
		needs: 'faults',
		async run(context) {
			const faults = context.faults;
			check(faults !== null, 'faults are required');
			await faults.failNext('outage');
			const result = await probeMailer(context.mailer, { to, from });
			check(
				!result.ok && result.kind === 'failed' && result.code === 'MAIL_FAILED',
				'an outage must resolve probeMailer as { kind: "failed", code: "MAIL_FAILED" }',
			);
			await nothingDelivered(context, 'the hand-over failed');
		},
	},
	{
		id: 'probe.transportCode',
		title:
			'a refusal and an outage carry no transportCode, or a short code matching the pattern',
		needs: 'faults',
		async run(context) {
			const faults = context.faults;
			check(faults !== null, 'faults are required');
			for (const kind of ['refusal', 'outage'] as const) {
				await faults.failNext(kind);
				const result = await probeMailer(context.mailer, { to, from });
				check(!result.ok, `a ${kind} must not resolve ok`);
				check(
					result.transportCode === undefined ||
						MAIL_TRANSPORT_CODE_PATTERN.test(result.transportCode),
					`the transportCode of a ${kind} must be absent or match ${MAIL_TRANSPORT_CODE_PATTERN} (A-Z a-z 0-9 _ . -, up to 64 characters): it never holds an address, a URL or a key`,
				);
			}
		},
	},
];
