# Proving a transport sends — `probeMailer`

A transport can be wired and still not send: a revoked key, a sender the
provider does not know, a closed port. `probeMailer(mailer, options)` sends one
short, fixed test message through the mailer your application really uses and
answers **a result instead of throwing**, so a script can print it and set an
exit code.

```ts
import { probeMailer } from '@softistx/mail';

const result = await probeMailer(mailer, { to: 'ops@example.com' });
// { ok: true, messageId: '…' }
// { ok: false, kind: 'refused', code: 'MAIL_REFUSED', transportCode?: 'SEND_DOMAIN_UNVERIFIED' }
// { ok: false, kind: 'failed', code: 'MAIL_FAILED', transportCode?: 'HTTP_503', retryAfterMs: 1500 | null }
```

## The signature

```ts
function probeMailer(mailer: Mailer, options: ProbeMailerOptions): Promise<ProbeMailerResult>;

interface ProbeMailerOptions {
	readonly to: Address;
	readonly from?: Address; // omit it to use the transport's default sender
	readonly idempotencyKey?: string; // omit it and every probe sends a new message
}
```

| Outcome | Result | When |
| --- | --- | --- |
| Sent | `{ ok: true, messageId }` | The transport accepted the message. `messageId` is `null` when it gives none |
| Refused | `{ ok: false, kind: 'refused', code, transportCode? }` | `send` threw `MailRefused`: a rejected key, an unknown sender, a malformed message. Running it again unchanged fails again. A probe with no `from`, on a transport with no default sender, is refused before any connection is made: give it a `from` before reading an outage into the result |
| Failed | `{ ok: false, kind: 'failed', code, retryAfterMs, transportCode? }` | `send` threw `MailFailure`: an outage, a timeout, a rate limit. `retryAfterMs` is the wait the transport asked for, or `null` |

`transportCode` is the transport's short, non-secret code for why (`SEND_DOMAIN_UNVERIFIED`, `HTTP_503`, `SMTP_550`, `ECONNECTION`, `NO_SENDER`). It is read from `error.transportCode`, else from the error's `cause.code`, and checked against `MAIL_TRANSPORT_CODE_PATTERN` (`/^[A-Za-z0-9_.-]{1,64}$/`): it is left out when there is none or the value does not match, so no free text reaches the result. Switch on it instead of reading a message; see [Errors](sending.md#errors).

Any other error is **rethrown**: it is a bug in the code, not an answer of the
transport.

## What the result never holds

The result carries a code, a delay and the transport's message id, nothing
else. An error's `message` and `cause` are dropped, so no key, no address and
no transport URL can reach a log or a terminal through it. Print the result
as it is.

The test message is fixed: a short subject, one sentence, no variable and no
link.

## The recipe: a `mail:probe <to>` script

Each application adds one script that builds its mailer **exactly as the
application does**, so the probe proves the configuration that runs in
production, and calls `probeMailer`. The transport is picked by
`MAIL_TRANSPORT`: `api` (the bumail Mail API), `smtp` (SMTP submission), and
`bumail`, a deprecated alias of `api`.

```ts
// scripts/mail-probe.ts — run as `bun run mail:probe <to>`
import { probeMailer, type Mailer } from '@softistx/mail';
import { createBumailMailer } from '@softistx/mail-bumail';
import { createSmtpMailer } from '@softistx/mail-smtp';
import nodemailer from 'nodemailer';

// Use the function that wires your application's mailer. It is repeated here
// only so the recipe is complete.
function createAppMailer(env: NodeJS.ProcessEnv): Mailer {
	const from = { name: 'Acme', address: 'noreply@acme.test' };
	switch (env.MAIL_TRANSPORT) {
		case 'api':
		case 'bumail': // deprecated alias of 'api'
			return createBumailMailer({
				url: env.BUMAIL_URL ?? '',
				key: env.BUMAIL_KEY ?? '',
				from,
			});
		case 'smtp':
			return createSmtpMailer({
				transporter: nodemailer.createTransport(env.SMTP_URL ?? ''),
				from,
			});
		default:
			throw new TypeError('MAIL_TRANSPORT must be "api" or "smtp"');
	}
}

const to = process.argv[2];
if (to === undefined) {
	console.error('usage: mail:probe <to>');
	process.exit(2);
}

const result = await probeMailer(createAppMailer(process.env), { to });
console.log(JSON.stringify(result));
process.exit(result.ok ? 0 : 1);
```

Exit `0` means the transport accepted the message; check the inbox to prove
delivery. Exit `1` prints `kind` and `code`; see
[Errors](sending.md#errors) and the transport's own errors page. Exit `2` is a
usage error. A wiring mistake (a missing `MAIL_TRANSPORT`) throws a
`TypeError` and the script stops with it: that is a bug in the configuration,
not an outcome of the transport.

A probe sends a real e-mail. Point `to` at a mailbox you own, and give it an
`idempotencyKey` only when you want a repeat run to deliver once.

## In the conformance suite

`@softistx/mail/conformance` runs `probeMailer` through every transport
(`probe.delivers`, `probe.refusal`, `probe.outage` and `probe.transportCode`, in `probeCases`), so a
transport that maps a refusal to anything but `MailRefused`, or an outage to
anything but `MailFailure`, or puts anything but a short code matching `MAIL_TRANSPORT_CODE_PATTERN` in `transportCode`, fails here too.

A transport package that runs `allMailerCases` against its own harness runs these four cases too once it bumps: its harness must pass them, and the two failure cases skip when it sets no `faults`.
