# Testing

The transport is tested against a local server answering as bumail's GraphQL
API does, with the conformance suite of the peer:

```ts
import { describeMailer } from '@softistx/mail/conformance';
import { createBumailMailer } from '@softistx/mail-bumail';

describeMailer('bumail', harness); // harness: open() starts the fake server
```

See `src/index.spec.ts` in the repository for the fake server: it records each
request, replays an idempotency key and injects faults (outage, `413`, `429`,
bad key, no id, non-JSON, a hang). Inline images are skipped in the suite
because `sendEmail` has no field for them.

In an application, point `url` at a local server, or pass your own `fetch`:

```ts
createBumailMailer({
	url: 'http://localhost/graphql',
	key: 'test',
	fetch: async () => Response.json({ data: { sendEmail: { id: 's1', messageId: 's1', status: 'QUEUED', suppressed: [], replayed: false } } }),
});
```

For webhooks, sign a body with the secret and call `verify({ headers, body })`;
`src/webhooks.spec.ts` shows a signing helper.
