# @softistx/mail-bumail

A [bumail](https://github.com/softistx/bumail) transport for
[`@softistx/mail`](https://github.com/softistx/mail/tree/develop/packages/mail),
over `fetch`, with no SDK and no dependency. It sends each message through
bumail's GraphQL `sendEmail` mutation, throws the `MailFailure` and
`MailRefused` of its `@softistx/mail` peer so `instanceof` holds whichever
transport is wired, and passes the `@softistx/mail/conformance` suite against a
local server answering as bumail's API does. Its `/webhooks` subpath verifies
bumail's signed webhooks.

```ts
import { createBumailMailer } from '@softistx/mail-bumail';

const mailer = createBumailMailer({
	url: 'https://mail.acme.test/graphql',
	key: process.env.BUMAIL_KEY ?? '',
	from: { name: 'Acme', address: 'noreply@acme.test' },
});

const { messageId } = await mailer.send({
	to: 'ada@example.com',
	subject: 'Confirm your address',
	html: '<p>…</p>',
	text: '…',
}); // bumail's send id — or it throws
```

## Install

```sh
bun add @softistx/mail-bumail @softistx/mail
```

Peers, both required:

- `@softistx/mail` (`^1`) — the port, the errors and the checks. One copy in your
  tree, so `error instanceof MailFailure` holds.
- `typescript` (6 or 7). Both bundler resolution
  (`"moduleResolution": "bundler"`) and `nodenext` are supported.

It runs wherever `fetch` and Web Crypto do — Node `>=20`, Bun, Deno, an edge
runtime — and imports no Node built-in, in `.` and in `./webhooks`.

## Exports

| Export | What it is |
| --- | --- |
| `createBumailMailer(options)` | A `Mailer` that sends each message with the `sendEmail` mutation |
| `BumailMailerOptions` | `{ url, key, from?, fetch?, timeoutMs? }` |
| `BumailErrorCode`, `BumailAnswer` | The codes bumail refuses with, and the shape of the `cause` of an error it answered |
| `probeKey(options)`, `ProbeKeyOptions`, `ProbeKeyResult` | Proves a service key at boot without delivering anything: `{ status: 'valid' \| 'rejected' \| 'scope' \| 'unreachable', code? }` |
| `answerOf(error)` | The `BumailAnswer` in an error's `cause`, or `undefined` |
| `formatAddress(address)` | An `Address` as `sendEmail` reads it: bare, or `"name" <address>` with the name quoted |
| `@softistx/mail-bumail/webhooks` | `createBumailWebhook`, `parseInboundEmail` and their types, see below |

## Options

| Option | Type | Default | |
| --- | --- | --- | --- |
| `url` | `string` | required | The GraphQL endpoint, `http(s)://…/graphql` |
| `key` | `string` | required | The API key, sent as `Authorization: Bearer <key>` |
| `from` | `Address` | none | The sender of a message that names none |
| `fetch` | `(url, init) => Promise<Response>` | the global `fetch` | For a proxy agent, or a test |
| `timeoutMs` | `number` | `30000` | A send taking longer fails with `MailFailure`. At most `2147483647` |

## Errors

A refusal means the message itself cannot go as it is; a failure means try
again, or fix the wiring.

```ts
import { MailFailure, MailRefused } from '@softistx/mail';

try {
	await mailer.send(message);
} catch (error) {
	if (error instanceof MailRefused) {
		// SEND_DOMAIN_UNVERIFIED, SEND_TOO_LARGE, SEND_RECIPIENTS_SUPPRESSED, a refused service key or account (401, FORBIDDEN, SEND_SCOPE_REQUIRED), …
		console.error((error.cause as { code: string }).code);
	} else if (error instanceof MailFailure) {
		// outage, timeout, SEND_RATE_LIMITED (retryAfterMs on cause), SEND_QUOTA_EXCEEDED
	}
}
```

`withRetry` of `@softistx/mail` reads the wait bumail asked for from the failure.

What this transport refuses before sending, because `sendEmail` has no field
for it: a message's `scheduledAt` (bumail sends at once; send when due) and an
attachment's `contentId` (inline images). A message's `tags` are not sent.
`sendBatch` is sequential: it sends one message after the other.

The errors this transport throws carry a `transportCode`: bumail's error code
(`SEND_DOMAIN_UNVERIFIED`), else `GRAPHQL_ERROR` (a GraphQL error at HTTP 200 with no usable code) or `HTTP_<status>` (`HTTP_503`), `SEND_REFUSED`,
`NO_SEND_ID`, `ETIMEDOUT`, `ECONNECTION` or `NO_SENDER`. `probeMailer` returns it.

```ts
catch (error) {
	if (error instanceof MailRefused && error.transportCode === 'SEND_DOMAIN_UNVERIFIED') { /* verify the domain */ }
}
```

## Proving the key at boot — `probeKey`

`probeKey({ url, key })` proves a service key without delivering anything and
resolves to `{ status, code? }`: `valid`, `rejected` (refuse to boot), `scope`
(the key works but its sending domain is `SEND_DOMAIN_UNVERIFIED` or
`SEND_DKIM_MISSING`: warn) or `unreachable` (an outage, a rate limit, a quota:
warn only). `answerOf(error)` reads bumail's `BumailAnswer` (`status`, `code`,
`retryAfterMs`) off an error `send` threw, or `undefined` when it holds none.

```ts
import { answerOf, probeKey } from '@softistx/mail-bumail';

// `url`, `key`, `mailer` and `message` stand for your own configuration.
const probe = await probeKey({ url, key });
if (probe.status === 'rejected') throw new Error(`bumail key refused (${probe.code})`);
if (probe.status !== 'valid') console.warn('bumail key not proven', probe);

try {
	await mailer.send(message);
} catch (error) {
	console.error(answerOf(error)?.code ?? 'no answer from bumail');
}
```

## Proving it sends

Prove that the configured transport sends with `probeMailer` from `@softistx/mail`: see [Proving a transport sends](https://github.com/softistx/mail/blob/develop/packages/mail/docs/guide/probing.md), the `mail:probe <to>` recipe.

## Webhooks

```ts
import { createBumailWebhook } from '@softistx/mail-bumail/webhooks';

const webhook = createBumailWebhook({ secret: process.env.BUMAIL_WEBHOOK_SECRET ?? '' });

export async function POST(request: Request) {
	const event = await webhook.verify(request); // MailEvent | null, or throws MailWebhookRefused
	if (event !== null) await record(event);
	return new Response(null, { status: 204 });
}
```

`MailWebhookRefused` is the error of the `@softistx/mail` peer, like `MailFailure`.

The signature is the Standard Webhooks one (`webhook-id`, `webhook-timestamp`,
`webhook-signature`, `whsec_` secrets, a 5-minute tolerance, several secrets
during a rotation). `email.delivered`, `email.deferred` and `email.bounced`
become `delivered`, `delayed` and `bounced`. `email.received` is not a delivery
event: `verify` answers `null` and `verifyInbound(request)` answers the typed
`InboundEmail`. A bounce has an empty `envelope.from` (the null reverse-path)
and an attachment the e-mail does not name has an empty `filename`: see
[Inbound e-mail](https://github.com/softistx/mail/blob/develop/packages/mail-bumail/docs/guide/webhooks.md#inbound-e-mail).

## Type safety, counted

**Nine plausible mistakes, nine refused** at compile time, each measured by a
`@ts-expect-error` in
[`test/types/refusals.ts`](https://github.com/softistx/mail/blob/develop/packages/mail-bumail/test/types/refusals.ts):
no `key`, no `url`, a `key` that may be `undefined`, `timeoutMs` as a duration
string, a `retries` option, the send id read as always present, a webhook
without a `secret`, `verify` given a parsed body, and a `MailWebhookErrorCode`
the union does not declare.

## Documentation

- [The guides](docs/README.md) — setup, errors, webhooks, testing.
- [Troubleshooting](docs/troubleshooting.md) — an error message, its cause and its fix.
- [Roadmap](docs/roadmap.md) — what is next, and what is not planned.

## Licence

MIT
