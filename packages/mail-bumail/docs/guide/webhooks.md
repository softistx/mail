# Webhooks

```ts
import { createBumailWebhook } from '@softistx/mail-bumail/webhooks';

const webhook = createBumailWebhook({ secret: process.env.BUMAIL_WEBHOOK_SECRET ?? '' });
```

`verify(request)` takes a `Request`, or `{ headers, body }` with the **raw**
body text (never parsed JSON), and answers a `MailEvent` or `null`.

| bumail event | `MailEvent` |
| --- | --- |
| `email.delivered` | `delivered` |
| `email.deferred` | `delayed` |
| `email.bounced` | `bounced`, `bounceType` `hard` or `soft` |
| anything else, `email.received` included | `null` |

A bad or missing signature (`INVALID_SIGNATURE`) or a timestamp more than
`toleranceMs` (default 5 minutes) from now (`EXPIRED_TIMESTAMP`) throws
`MailWebhookRefused`: answer `401`.

## Signature

Standard Webhooks: `webhook-id`, `webhook-timestamp`, `webhook-signature`
(`v1,<base64>`, several space-separated), HMAC-SHA256 of
`id.timestamp.body`, key = the `whsec_` secret decoded. Web Crypto only; the
comparison is constant time. Headers are read case-insensitively.

## Rotation

Pass the old and the new secret; a request signed by either is accepted:

```ts
createBumailWebhook({ secret: [process.env.NEW_SECRET ?? '', process.env.OLD_SECRET ?? ''] });
```

Drop the old one once bumail stops signing with it.

## Inbound e-mail

```ts
const inbound = await webhook.verifyInbound(request); // InboundEmail | null

if (inbound) {
	console.log(inbound.subject, inbound.matched.kind, inbound.attachments.length);
}
```

`InboundEmail` carries `messageId`, `receivedAt`, the SMTP `envelope`,
`matched` (mailbox, alias or domain), `headers`, `subject`, `text`, `html`,
`truncated`, `attachments` (each a signed `url`), `raw` and `urlsExpireAt`.
`text` and `html` are capped; `raw.url` holds the whole message. Fetch the
links before `urlsExpireAt`.

Two fields are valid though empty, so read them before using them:

- `envelope.from` is `''` for a bounce and some auto-replies, whose SMTP
  sender is the null reverse-path (`MAIL FROM:<>`). Never reply to it; the
  `From` header still names the system that wrote the message. `envelope.to`
  is never empty.
- An attachment's `filename` is `''` when the MIME part names none (an
  inline part, a forwarded message; bumail sends `null`). Name the file
  yourself:

```ts
if (inbound !== null) {
	for (const [index, file] of inbound.attachments.entries()) {
		const name = file.filename || `attachment-${index + 1}`;
		const bytes = await (await fetch(file.url)).arrayBuffer();
		// Store `bytes` under `name`.
	}

	if (inbound.envelope.from === '') {
		// The null sender (a bounce, some auto-replies): record it, never answer it.
	}
}
```

`verifyInbound` answers `null` for another event type, or for a payload
missing what every inbound e-mail has: `messageId`, `receivedAt`,
`envelope.to`, an `envelope.from` string, `matched` (a `kind` of `mailbox`,
`alias` or `domain`, and an `address`), `raw.url`, or an attachment's
`contentType`, `size` or `url` (or a `filename` that is not a string, `null`
or absent). See
[Troubleshooting](../troubleshooting.md#verifyinbound-answers-null-for-a-bounce-or-an-e-mail-with-an-unnamed-attachment).
