# Setting up

```ts
import { createBumailMailer } from '@softistx/mail-bumail';

const key = process.env.BUMAIL_KEY;
if (!key) throw new Error('BUMAIL_KEY is not set');

export const mailer = createBumailMailer({
	url: 'https://mail.acme.test/graphql',
	key,
	from: { name: 'Acme', address: 'noreply@acme.test' },
	timeoutMs: 10_000,
});
```

Read the key where the process starts and decide its absence there:
`process.env.X` alone does not compile (`string | undefined`). A key holding
whitespace is a `TypeError` at wiring; trim it.

## The request

Each message is one `sendEmail(input)` mutation; the message travels as a
GraphQL variable, never spliced into the document, with
`Authorization: Bearer <key>`. `to`, `replyTo`, `headers`,
`subject`, `text`, `html` and attachments (bytes in base64) map to
`SendEmailInput`. An address with a name is sent as `"name" <address>`, the name
quoted. `send` answers `{ messageId }`, bumail's send id (not the RFC
Message-ID).

## Idempotency

A message's `idempotencyKey` is sent as `sendEmail`'s own `idempotencyKey`. A
retry within bumail's 24 hours answers the first send's id; the same key on a
different message is a `MailRefused` (`SEND_IDEMPOTENCY_CONFLICT`).

```ts
await mailer.send({ ...message, idempotencyKey: 'order-42/receipt' });
```

## What is refused before sending

`sendEmail` has no field for these, so the transport refuses them with a
`MailRefused` rather than dropping them silently:

- `scheduledAt` — bumail sends at once. Send the message when it is due.
- an attachment's `contentId` (inline `cid:` image) — link the image by URL.

A message's `tags` are ignored. `send` also refuses a message with no sender:
give the message a `from`, or the mailer a default one.

## Many messages

`sendBatch(messages)` sends them one after the other and reports each result;
there is no bulk mutation.
