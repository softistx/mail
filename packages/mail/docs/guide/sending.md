# Sending

This page is for calling `mailer.send`: the shape of what it takes, the
addresses, headers and attachments it accepts, one-click unsubscribe, the
idempotency key that makes a retry safe, scheduling a send ahead, what it
answers, and what it throws.

```ts
import { createMemoryMailer } from '@softistx/mail';

const mailer = createMemoryMailer(); // in production, a transport's mailer

const sent = await mailer.send({
	to: 'ada@example.com',
	from: { name: 'Example', address: 'noreply@example.com' },
	subject: 'Your password was changed',
	html: '<p>Your password was changed.</p>',
	text: 'Your password was changed.',
});

sent.messageId; // 'memory-1'
```

## The port

```ts
interface Mailer {
	send(message: MailMessage): Promise<SentMail>;
	sendBatch?(messages: readonly MailMessage[]): Promise<readonly MailBatchResult[]>;
}

interface SentMail {
	readonly messageId: string | null;
}
```

`send` resolves **only once the transport has handed the e-mail over** to its
provider. `messageId` is the id the provider gave it, or `null` when it gives
none — an absence, not a failure. It is not a promise the e-mail reached an
inbox: a bounce happens after the hand-over, and `send` does not report it.

`sendBatch` is optional, and rarely called directly: see
[Sending many at once](#sending-many-at-once--sendbatch) below.

Anything else rejects, with one of the two errors below. A mailer never
resolves `false` and never logs and resolves.

Depend on `Mailer`, not on a transport, so a test can pass the memory mailer
where production passes SMTP:

```ts
import type { Mailer } from '@softistx/mail';

export class Accounts {
	constructor(private readonly mailer: Mailer) {}

	async passwordChanged(user: { email: string }): Promise<void> {
		await this.mailer.send({
			to: user.email,
			subject: 'Your password was changed',
			html: '<p>Your password was changed.</p>',
			text: 'Your password was changed.',
		});
	}
}
```

## The message

```ts
interface Rendered {
	readonly subject: string;
	readonly html: string;
	readonly text: string;
}

interface MailMessage extends Rendered {
	readonly to: Address | readonly Address[];
	readonly from?: Address;
	readonly replyTo?: Address;
	readonly headers?: Readonly<Record<string, string>>;
	readonly attachments?: readonly MailAttachment[];
	readonly idempotencyKey?: string;
	readonly tags?: Readonly<Record<string, string>>;
	readonly scheduledAt?: Date;
}

interface MailAttachment {
	readonly filename: string;
	readonly content: Uint8Array;
	readonly contentType: string;
}
```

| Field | Type | Required | Effect |
| --- | --- | --- | --- |
| `subject` | `string` | yes | The subject line. No line break: a line break in a subject is a header injection |
| `html` | `string` | yes | The HTML part, sent as is — escaping is the renderer's job |
| `text` | `string` | yes | The plain-text part. Every e-mail has one |
| `to` | `Address \| readonly Address[]` | yes | One recipient or several, at least one |
| `from` | `Address` | no | The sender. `checkMessage` does not require one: a transport is usually wired with a default sender, and one without a default may refuse a message without `from` — see its documentation |
| `replyTo` | `Address` | no | Where replies go |
| `headers` | `Record<string, string>` | no | Extra headers, such as `X-Entity-Ref-ID`, or the two of [one-click unsubscribe](#one-click-unsubscribe) |
| `attachments` | `readonly MailAttachment[]` | no | Files sent with the e-mail, in order, as bytes — see [Attachments](#attachments). An empty list is the same as none |
| `idempotencyKey` | `string` | no | Names this send, so sending it again delivers it once where the transport can deduplicate — see [Idempotency](#idempotency--sending-once). 1 to 256 visible ASCII characters |
| `tags` | `Record<string, string>` | no | Labels for the provider's dashboard and webhooks, never part of the e-mail — see [Tags](#tags--labels-for-the-provider). Each name and value 1 to 256 ASCII letters, digits, `_` or `-` |
| `scheduledAt` | `Date` | no | Sends the e-mail later instead of now — see [Scheduling](#scheduling--scheduledat). No more than 30 days ahead |

`Rendered` is what the renderer answers — `mails.render('verify-email', { name, link })`
fills the values only known at send time into a built Maizzle template — and a
rendered e-mail is spread into the message and addressed:

```ts
import { type Mailer } from '@softistx/mail';
import { createMailRenderer } from '@softistx/mail/renderer';

const mails = createMailRenderer({ dir: 'dist' });

export async function sendVerification(mailer: Mailer, to: string, name: string, link: string): Promise<void> {
	await mailer.send({ to, ...mails.render('verify-email', { name, link }) });
}
```

See [Rendering](rendering.md). Any function answering the same shape fits too:

```ts
import type { Mailer, Rendered } from '@softistx/mail';

// Hand-written: any function answering Rendered is accepted.
function welcome(): Rendered {
	return {
		subject: 'Welcome aboard',
		html: '<p>Welcome aboard.</p>',
		text: 'Welcome aboard.',
	};
}

export async function sendWelcome(mailer: Mailer, email: string): Promise<void> {
	await mailer.send({ ...welcome(), to: email });
}
```

Escaping is the renderer's job: `createMailRenderer` HTML-escapes every value
it fills into `html` ([Rendering — escaping](rendering.md#escaping)). A
hand-written function that interpolates a value must escape it in `html`
itself.

## Addresses

```ts
type Address = string | { readonly name: string; readonly address: string };
```

A string is **only** an address. A display name goes in the object form, so a
transport never parses one — and a string a parser would read as more than
one mailbox is refused. A name is free text — `Doe, John` is a name — and
is refused only when it holds a line break; quoting or encoding it in a header
is the transport's job, which the conformance suite checks:

```ts
import type { MailMessage, Rendered } from '@softistx/mail';

declare const rendered: Rendered;

const message: MailMessage = {
	...rendered,
	to: ['ada@example.com', { name: 'Grace Hopper', address: 'grace@example.com' }],
	from: { name: 'Example', address: 'noreply@example.com' },
	replyTo: 'support@example.com',
};
```

What is checked is deliberately loose: one `@`, something on each side, and
none of what an address list reads as structure — no whitespace, no angle
bracket, no `,` or `;` (a second address), no `:` (a group). Whether the
mailbox exists is the receiving server's question.

| Written | Answer |
| --- | --- |
| `'ada@example.com'` | accepted |
| `{ name: 'Ada', address: 'ada@example.com' }` | accepted |
| `'Ada <ada@example.com>'` | `MailRefused`: `send: to is not an e-mail address` |
| `'root,ada@example.com'` | `MailRefused`: `send: to is not an e-mail address` — a provider parsing it would send to `ada` alone, or to two mailboxes |
| `{ name: 'Doe, John', address: 'john@example.com' }` | accepted: a name is free text |
| no `to`, or `to: []` | `MailRefused`: `send: to must hold at least one address` |
| `to: [undefined]` | `MailRefused`: `send: to[0] is not an e-mail address` |
| `{ name: 'A\r\nBcc: x@y.z', address: 'a@b.c' }` in `from` | `MailRefused`: `send: from.name must be a string without a line break` |
| `{ name: 'Ada' }` | a compile error: `address` is required |

`addressOf(address)` answers the bare address of either form, and
`recipientsOf(message)` every recipient's, in order — mostly useful to a
transport:

```ts
import { addressOf, recipientsOf } from '@softistx/mail';

addressOf({ name: 'Ada', address: 'ada@example.com' }); // 'ada@example.com'
recipientsOf({
	to: ['a@example.com', { name: 'B', address: 'b@example.com' }],
	subject: 's',
	html: 'h',
	text: 't',
}); // ['a@example.com', 'b@example.com']
```

## Headers

A header name is letters, digits and hyphens; neither a name nor a value may
hold a line break. What the transport writes from the message — the
addresses, the subject, the MIME structure — cannot be set here: `To`, `Cc`,
`Bcc`, `From`, `Sender`, `Reply-To`, `Return-Path`, `Subject`,
`MIME-Version` and any `Content-*` are refused, in any case. A `Bcc` among
the headers would reach an SMTP envelope as a recipient no check saw:

```ts
import type { MailMessage, Rendered } from '@softistx/mail';

declare const rendered: Rendered;

const message: MailMessage = {
	...rendered,
	to: 'ada@example.com',
	headers: { 'X-Entity-Ref-ID': 'welcome-42' },
};
```

`List-Unsubscribe` and `List-Unsubscribe-Post` are headers like any other,
but write them with [`listUnsubscribe`](#one-click-unsubscribe), which checks
the URL.

| Written | Answer |
| --- | --- |
| `{ 'X Bad': 'v' }` | `MailRefused`: `send: a header name must be letters, digits and hyphens` |
| `{ 'X-Ref': 'a\r\nb' }` | `MailRefused`: `send: header X-Ref must be a string without a line break` |
| `{ Bcc: 'eve@example.com' }` | `MailRefused`: `send: header Bcc is reserved — addresses, the subject and the MIME structure are never custom headers` |
| `{ 'content-type': 'text/plain' }` | `MailRefused`: `send: header content-type is reserved — …` |

## One-click unsubscribe

`listUnsubscribe` answers the two headers that give an e-mail the
"Unsubscribe" button Gmail and Yahoo show next to the sender (RFC 8058, with
RFC 2369's `List-Unsubscribe`), to spread into `headers`:

```ts
import { listUnsubscribe } from '@softistx/mail';

listUnsubscribe({ url: 'https://example.com/unsubscribe?token=s3cr3t' });
// {
//   'List-Unsubscribe': '<https://example.com/unsubscribe?token=s3cr3t>',
//   'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
// }

listUnsubscribe({ url: 'https://example.com/unsubscribe?token=s3cr3t', mailto: 'unsubscribe@example.com' });
// 'List-Unsubscribe': '<https://example.com/unsubscribe?token=s3cr3t>, <mailto:unsubscribe@example.com>'
```

```ts
interface ListUnsubscribeOptions {
	readonly url: string;
	readonly mailto?: string;
}

// A type, not an interface, so it goes into `headers` as it is.
type ListUnsubscribeHeaders = {
	readonly 'List-Unsubscribe': string;
	readonly 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click';
};

function listUnsubscribe(options: ListUnsubscribeOptions): ListUnsubscribeHeaders;
```

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `url` | `string` | required | The `https:` URL a mail client POSTs `List-Unsubscribe=One-Click` to. One per recipient, carrying what identifies them — `https://example.com/unsubscribe?token=…`. Written first in `List-Unsubscribe` |
| `mailto` | `string` | none | A bare address that unsubscribes whoever writes to it, for clients that only send mail. Written after the URL as `<mailto:…>` |

The headers travel as any other: `checkMessage` accepts them, and every
transport sends them unchanged. Spread them into `headers` — alone, as
`headers: { ...listUnsubscribe({ url }) }`, or beside headers of your own:

```ts
import { listUnsubscribe, type MailMessage, type Rendered } from '@softistx/mail';

declare const rendered: Rendered;
declare const token: string;

const message: MailMessage = {
	...rendered,
	to: 'ada@example.com',
	headers: {
		...listUnsubscribe({ url: `https://example.com/unsubscribe?token=${encodeURIComponent(token)}` }),
		'X-Entity-Ref-ID': 'newsletter-2026-09',
	},
};
```

### What Gmail and Yahoo require

Since 2024, a sender of bulk mail to Gmail or Yahoo addresses must, on
marketing and subscribed mail:

- carry **both** headers, `List-Unsubscribe` with an `https:` URL and
  `List-Unsubscribe-Post: List-Unsubscribe=One-Click`;
- have them covered by a **DKIM signature** of the sending domain, so nobody
  can add or change them on the way;
- honour the unsubscribe promptly — within two days.

The DKIM signature is the sender's, not this package's: `listUnsubscribe`
writes the headers, and whatever signs the message must include them.

| Transport | Who signs |
| --- | --- |
| `@softistx/mail-resend` | Resend, with the DKIM key of your verified domain. Check that its `h=` names both headers in a received message's `DKIM-Signature` |
| `@softistx/mail-smtp` | Your relay, or nodemailer's own `dkim` option on the transporter you create. A relay that does not DKIM-sign leaves the headers unsigned, and the message fails the requirement |

### Which e-mails carry it

**Marketing and bulk mail** — a newsletter, a digest, a product announcement,
anything the recipient subscribed to and can stop receiving.

**Not transactional mail** — a password reset, a sign-in code, an e-mail
verification, a receipt, a security alert. The recipient cannot opt out of
those, and an "Unsubscribe" button next to a sign-in code invites them to
try. Leave `headers` without it.

### The endpoint

The URL is yours. It must:

- **unsubscribe on a `POST`** whose form body is `List-Unsubscribe=One-Click`
  — sent as `application/x-www-form-urlencoded` or `multipart/form-data`,
  which `request.formData()` both reads;
- do it **with no login, no confirmation page and no redirect**, from the
  URL alone — the mail client sends no cookie, so the endpoint takes no CSRF
  token either — and answer **2xx**;
- on a **`GET`** — the same URL in the body of the e-mail, clicked by a
  person — **show a page, never unsubscribe**: link scanners and previews
  fetch every URL in an e-mail. The page's button can post the same form.

```ts
// Yours: the token store.
declare function unsubscribeByToken(token: string): Promise<boolean>; // false: unknown token

export async function unsubscribeHandler(request: Request): Promise<Response> {
	const token = new URL(request.url).searchParams.get('token') ?? '';

	if (request.method === 'POST') {
		const form = await request.formData();
		if (form.get('List-Unsubscribe') !== 'One-Click') return new Response(null, { status: 400 });
		await unsubscribeByToken(token); // an unknown token answers 200 too: nothing to tell a mail client
		return new Response(null, { status: 200 });
	}

	// GET: a person followed the link in the e-mail. Show, do not act.
	const page = `<!doctype html><title>Unsubscribe</title>
<form method="post"><input type="hidden" name="List-Unsubscribe" value="One-Click">
<button>Unsubscribe</button></form>`;
	return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
```

The form posts to its own URL, token included, so the page and the mail
client take the same path. In a framework, mount it at the URL you pass:
with Hono, `app.on(['GET', 'POST'], '/unsubscribe', (c) => unsubscribeHandler(c.req.raw))`.

### The token is a credential

Anyone holding the URL can unsubscribe that recipient. Make the token
unguessable (random, or signed), keep it valid for as long as the e-mail may
be read, and **never log it** — nor the URL that carries it, nor the query
string of the endpoint's access log. `listUnsubscribe` does its part: a
refused `url` is reported by the rule it broke, never quoted.

### Signing the token — `signUnsubscribeToken` and `verifyUnsubscribeToken`

`@softistx/mail/unsubscribe-token` makes the token and checks it on the `POST`,
with `node:crypto` only. It imports a Node built-in, so it is its own subpath:
`@softistx/mail` itself still runs anywhere.

```ts
import { listUnsubscribe } from '@softistx/mail';
import {
	signUnsubscribeToken,
	verifyUnsubscribeToken,
} from '@softistx/mail/unsubscribe-token';

const secret = process.env.UNSUBSCRIBE_SECRET as string; // at least 32 characters

const token = signUnsubscribeToken({ user: 'u_1', list: 'news' }, secret);
const headers = listUnsubscribe({ url: `https://example.com/unsubscribe?token=${token}` });

// In the POST handler:
export function unsubscribeFrom(received: string): { user: string; list: string } | null {
	return verifyUnsubscribeToken<{ user: string; list: string }>(received, secret);
}
```

```ts
type UnsubscribeClaims = string | number | boolean | readonly UnsubscribeClaims[] | { readonly [key: string]: UnsubscribeClaims | null };

function signUnsubscribeToken(claims: UnsubscribeClaims, secret: string): string;
function verifyUnsubscribeToken<T extends UnsubscribeClaims = UnsubscribeClaims>(token: string, secret: string): T | null;
```

| Rule | Why |
| --- | --- |
| The token is `base64url(claims).base64url(HMAC-SHA256)`, a version tag inside the claims | URL-safe as it is, and a future layout is told apart |
| Signed, **not encrypted** | Anyone holding the link reads the claims: put ids, never an address |
| No expiry | The link in an old e-mail must keep working; claim only what switches mail off |
| `verify` answers `null` for a forged, tampered, truncated or malformed token, or another secret's | An absence is `null`; answer 400 |
| The signature is compared in constant time, after a length check | No timing signal on the signature |
| A secret under 32 characters is a `TypeError`, on both sides | Fails at the first call, not as a weak token. Use random bytes, such as `openssl rand -base64 48` |
| `null`, `undefined`, a function or a cycle as claims is a `TypeError` | `null` is what `verify` answers for "not a token" |
| The claims are returned as written, not checked | Narrow them (`typeof claims.user === 'string'`) before using them |

Rotating the secret invalidates every link already sent.

### Commas must be percent-encoded

`List-Unsubscribe` is a comma-separated list of URLs: a raw `,` in the URL
would start a second one, so it is refused. `encodeURIComponent` and
`URLSearchParams` both write `%2C`; a URL built with `URL` is passed as
`url.href` — a `URL` object is a compile error:

```ts
import { listUnsubscribe } from '@softistx/mail';

declare const token: string;

const url = new URL('https://example.com/unsubscribe');
url.searchParams.set('token', token);
url.searchParams.set('lists', 'news,offers'); // written lists=news%2Coffers

listUnsubscribe({ url: url.href });
```

### Refusals

The URL and the address are checked when the headers are built, before
anything is sent, and the URL is written as a parser reads it —
`new URL(url).href`: the host lowered, `https:///host` or an empty `@`
dropped, and any character a query cannot hold as is percent-encoded
(a `'` in the query becomes `%27`). A host's escapes are decoded, so the URL
written is checked as well: `https://a%2Cb.test/` is refused. A `MailRefused` names the rule, never the value:

| Written | Answer |
| --- | --- |
| `url: 'https://example.com/u?token=…'`, `'https://example.com:8443/u?list=a%2Cb'` | accepted |
| `url: 'http://example.com/u'`, `'mailto:u@example.com'`, `'/unsubscribe'`, `''`, `'https://user:pass@example.com/u'`, `'https://exämple.com/u'` | `MailRefused`: `listUnsubscribe: url must be an https:// URL in printable ASCII, without credentials, <, >, quotes or a raw comma` |
| a `url` holding a space, a tab, a line break, a character outside ASCII, `<`, `>`, a double quote, a backtick, a backslash, a brace, `|`, `^`, a raw `,`, or a `%` that starts no escape | `MailRefused`: the same message |
| `mailto: 'Unsub <u@example.com>'`, `'u@example.com, v@example.com'`, `'unsubscribe'`, `'mailto:u@example.com'`, `'u@example.com?subject=x'`, `'ü@example.com'` | `MailRefused`: `listUnsubscribe: mailto must be a bare e-mail address, as unsubscribe@example.com` |
| `listUnsubscribe(null)` | `TypeError`: `listUnsubscribe: options must be an object, as { url }` |
| `url: new URL(…)` | a compile error; at run time `TypeError`: `listUnsubscribe: url must be a string` |
| `mailto: 42` | a compile error; at run time `TypeError`: `listUnsubscribe: mailto must be a string` |

A `TypeError` is a mistake in the code, not in the data: no request handler
should answer one. A `MailRefused` usually means a URL built from a value that
was not encoded — keep the call inside the `try` that handles `MailError`.

### A realistic case — a newsletter, one URL per subscriber

```ts
import { listUnsubscribe, MailError, type Mailer } from '@softistx/mail';
import { createMailRenderer } from '@softistx/mail/renderer';

// Yours: the subscriber store.
declare function subscribersOf(list: string): AsyncIterable<{ id: string; email: string; name: string; token: string }>;

const mails = createMailRenderer({ dir: 'dist' });

export async function sendIssue(mailer: Mailer, issue: string): Promise<{ sent: number; failed: string[] }> {
	let sent = 0;
	const failed: string[] = [];
	for await (const subscriber of subscribersOf('news')) {
		const unsubscribe = `https://example.com/unsubscribe?token=${encodeURIComponent(subscriber.token)}`;
		try {
			await mailer.send({
				to: subscriber.email,
				...mails.render('newsletter', { name: subscriber.name, unsubscribe }), // the link in the body
				headers: { ...listUnsubscribe({ url: unsubscribe }) }, // the button in the mail client
				idempotencyKey: `newsletter-${issue}/${subscriber.id}`,
			});
			sent += 1;
		} catch (error) {
			if (!(error instanceof MailError)) throw error;
			failed.push(subscriber.id); // an id, never the address or the token
		}
	}
	return { sent, failed };
}
```

## Attachments

An attachment is a file's **bytes**, its name and its type:

| Field | Type | Effect |
| --- | --- | --- |
| `filename` | `string` | The name the recipient's mail client shows and saves it as. Not empty, not `.` or `..`; no `/` or `\`, no line break, no control or format character. Accents and spaces are fine: the transport encodes the name |
| `content` | `Uint8Array` | The bytes, sent as they are. A Node `Buffer` is a `Uint8Array` |
| `contentType` | `string` | A bare `type/subtype`, as `application/pdf` or `text/calendar` — no parameters, and never `multipart/*` or `message/*`, which are not files. Nothing guesses it from the file name |
| `contentId` | `string`, optional | Makes it an [inline image](#inline-images--cid) the HTML shows as `cid:<contentId>` |

```ts
import { readFile } from 'node:fs/promises';
import type { Mailer } from '@softistx/mail';
import { createMailRenderer } from '@softistx/mail/renderer';

const mails = createMailRenderer({ dir: 'dist' });

export async function sendInvoice(mailer: Mailer, to: string, name: string, number: string): Promise<void> {
	const pdf = await readFile(`invoices/${number}.pdf`); // your storage: a Buffer
	await mailer.send({
		to,
		...mails.render('invoice', { name, number }),
		attachments: [{ filename: `invoice-${number}.pdf`, content: pdf, contentType: 'application/pdf' }],
	});
}
```

Bytes from anywhere fit — a file read with `readFile`, a PDF your code just
generated, what `fetch` answered (`new Uint8Array(await response.arrayBuffer())`),
or text you encoded (`new TextEncoder().encode(csv)`).

**There is no `path`, no URL and no stream.** A transport never reads a file
from disk or fetches a URL to attach it: a value that came from outside —
a file name in a request, a link in a database — can then never make an
e-mail carry a file it should not. The SMTP transport tells nodemailer so
explicitly. Read the file yourself, where you decide which files may be read.

**A large or sensitive file is a link.** Every provider caps the whole
message — about 25 MB sending through Gmail, 40 MB at Resend once encoded —
and base64, which every transport uses on the way, makes a file a third
larger. A file in an e-mail also stays in an inbox forever, forwarded or not.
Put a signed, expiring URL in the template instead; a
[URL variable](rendering.md) is already checked (`http:`, `https:` or
`mailto:` only):

```ts
import type { Mailer } from '@softistx/mail';
import { createMailRenderer } from '@softistx/mail/renderer';

declare function signedUrl(key: string, expiresInSeconds: number): Promise<string>; // your storage

const mails = createMailRenderer({ dir: 'dist' });

export async function sendExport(mailer: Mailer, to: string, key: string): Promise<void> {
	const link = await signedUrl(key, 24 * 3600);
	await mailer.send({ to, ...mails.render('export-ready', { link }) });
}
```

An image the HTML shows from the e-mail itself is an attachment with a
`contentId`: see [Inline images](#inline-images--cid) below.

`checkMessage` refuses, naming where and never the file's name:

| Written | Answer |
| --- | --- |
| `attachments: pdf` — one, not in a list | a compile error; at run time `MailRefused`: `send: attachments must be an array` |
| `[null]` | `MailRefused`: `send: attachments[0] must be an object, as { filename, content, contentType }` |
| `{ filename, content: '%PDF-1.7', contentType }`, or `{ filename, path, contentType }` | a compile error; at run time `MailRefused`: `send: attachments[0].content must be a Uint8Array — the file's bytes, never a path or a URL` |
| `filename: 'invoices/42.pdf'`, `'..\\42.pdf'`, `'..'`, `''`, or one holding a line break or a right-to-left override | `MailRefused`: `send: attachments[0].filename must be a file name — not empty, not . or .., without / or \, a line break or a control character` |
| `contentType: 'text/plain; charset=utf-8'`, `'pdf'`, or `'message/rfc822'` | `MailRefused`: `send: attachments[0].contentType must be a file's type/subtype, as application/pdf — never multipart/* or message/*` |
| `attachments: []` | accepted: the same as none |

A message the provider refuses — too large, or an attachment it will not
carry — is a `MailRefused` from the transport (an SMTP `552`; a Resend `400`,
`413` or `422`), and sending it again unchanged fails again: send a link
instead.

## Inline images — `cid:`

An attachment with a `contentId` is shown **inside** the HTML: `<img
src="cid:logo@acme.test">` displays the attachment whose `contentId` is
`logo@acme.test`. The image travels with the e-mail, so it shows without the
mail client fetching anything — and a client that blocks remote images still
shows it.

Write the `cid:` in the template, as it is: it is part of the design, not a
value known at send time.

```html
<!-- emails/receipt.vue -->
<img src="cid:logo@acme.test" alt="Acme" width="120" height="40">
```

Then attach the image under that id on every send of the e-mail:

```ts
import { readFile } from 'node:fs/promises';
import type { MailAttachment, Mailer } from '@softistx/mail';
import { createMailRenderer } from '@softistx/mail/renderer';

const mails = createMailRenderer({ dir: 'dist' });

// Read once, at start-up: the same bytes go with every receipt.
const logo: MailAttachment = {
	filename: 'logo.png',
	content: await readFile('assets/logo.png'),
	contentType: 'image/png',
	contentId: 'logo@acme.test',
};

export async function sendReceipt(mailer: Mailer, to: string, name: string, pdf: Uint8Array): Promise<void> {
	await mailer.send({
		to,
		...mails.render('receipt', { name }),
		attachments: [logo, { filename: 'receipt.pdf', content: pdf, contentType: 'application/pdf' }],
	});
}
```

**The id.** A `contentId` is the attachment's `Content-ID` header (RFC 2392)
without its angle brackets. It is 1 to 127 characters — letters, digits and
`.` `_` `~` `+` `-`, with at most one `@` between two runs of them, as
`logo` or `logo@acme.test` — so the `cid:` URL is the id as written, with
nothing to percent-encode, and every provider takes it (Resend takes fewer
than 128). Two attachments of one message never share an id. The id is
compared as written — `cid:Logo` does not name `logo` — once the URL is
percent-decoded, as RFC 2392 says: `cid:logo%40acme.test` names
`logo@acme.test`.

**Every `cid:` the HTML shows needs its attachment.** `checkMessage` reads
each `cid:` URL where HTML uses one — an attribute value, quoted or not
(`src="cid:…"`, `background=cid:…`, the first candidate of a `srcset`), or a
CSS `url(cid:…)`, quoted or not, in a `style` attribute or element — in any
case of `cid:`, and refuses the message when no attachment's `contentId`
names it. Without the check, the e-mail goes out with a broken image, and
nothing tells anyone. A `cid:` in the text part, or in the HTML's prose, is
not a reference and is not read. The reverse is
allowed: an attachment whose id the HTML never names is sent, and a mail
client usually lists it as a file.

**Not in a URL variable.** A placeholder in `src` or `href` is filled only with
an `http:`, `https:` or `mailto:` URL; `cid:logo` there is refused by
`render` like `javascript:`. A URL filled at send time may come from outside,
and would then choose which attachment the e-mail shows.

**Portability.** Most desktop and mobile clients show inline images; some
webmails list them as attachments too, or not at all. For a logo on every
e-mail, an `https:` image — what `@softistx/mail-ui`'s templates use — remains
the most portable choice; an inline image suits a picture that must show with
remote images blocked, or that must not live on a public URL.

What each transport sends:

| Transport | The `contentId` becomes |
| --- | --- |
| `@softistx/mail-smtp` | nodemailer's `cid`: a `Content-ID` header, `Content-Disposition: inline`, the image in a `multipart/related` beside the HTML |
| `@softistx/mail-resend` | the attachment's `content_id` |
| the memory mailer | kept on the attachment in `mailer.sent` |

`checkMessage` refuses, naming where and never the id:

| Written | Answer |
| --- | --- |
| `contentId: '<logo@acme.test>'`, `''`, `'logo image'`, `'a@b@c'`, `'logo%40acme'`, or longer than 127 characters | `MailRefused`: `send: attachments[0].contentId must be 1 to 127 letters, digits and . _ ~ + -, with at most one @, as logo@acme.test` |
| two attachments with `contentId: 'logo'` | `MailRefused`: `send: attachments[1].contentId is already another attachment's — a contentId names one file` |
| `html: '<img src="cid:logo">'` and no attachment with `contentId: 'logo'` | `MailRefused`: `send: html shows a cid: URL that no attachment's contentId names — attach the image with that contentId` |
| `cid: 'logo'` on an attachment | a compile error: the field is `contentId` |

## Idempotency — sending once

A send that fails with `MailFailure` may still have reached the provider: a
timeout, a dropped connection. Retrying it can deliver the e-mail twice.
`idempotencyKey` names the send, so a transport that can deduplicate delivers
it once however often it is sent:

```ts
import type { Mailer, Rendered } from '@softistx/mail';

export async function sendReceipt(mailer: Mailer, order: { id: string; email: string }, rendered: Rendered): Promise<void> {
	await mailer.send({
		...rendered,
		to: order.email,
		idempotencyKey: `order-${order.id}/receipt`, // the same for every retry of this receipt
	});
}
```

**Derive the key from what the e-mail is about** — an order id, a user id
and a purpose (`user-7/welcome`, `invitation-19`) — **never from the time or
a random value**: a retry would carry a new key, and deliver again. **A key
names one e-mail**: two different e-mails about the same thing need two keys
(`order-42/receipt`, `order-42/shipped`) — a transport that deduplicates
refuses a different message under a key it already delivered.

```ts
declare const order: { id: string };
declare const userId: string;
declare const resetRequestId: string;

const receipt = `order-${order.id}/receipt`; // one receipt per order
const welcome = `user-${userId}/welcome`; // one welcome per user
const reset = `password-reset/${resetRequestId}`; // per request, not per user: a second request is a second e-mail

const wrong = `receipt-${Date.now()}`; // a retry gets a new key, and delivers again
const wrongToo = crypto.randomUUID(); // the same
```

**What each transport does with it:**

| Transport | Effect |
| --- | --- |
| `createMemoryMailer()` | The same message under a key it already delivered answers that delivery's `messageId`, and delivers nothing more; a different message under that key is a `MailRefused`. A send that failed leaves its key free. See [Testing — idempotency](testing.md#idempotencykey--a-retry-delivers-once) |
| `@softistx/mail-resend` | Sent as Resend's `Idempotency-Key` header. Resend keeps a key for 24 hours: a retry within them answers the first send's id and delivers nothing more; the same key with a different message is refused (`MailRefused`) |
| `@softistx/mail-smtp` | Ignored: SMTP has no such mechanism, so a message sent twice is delivered twice |

A transport that cannot deduplicate ignores the key; it never refuses the
message for carrying one. So a key is always safe to set, and only makes a
retry safe where the transport honours it. It is never written into the
e-mail itself.

`checkMessage` refuses a key that is not 1 to 256 visible ASCII characters —
empty, too long, holding a space, a line break or an accented letter, or not
a string — without quoting it:

| Written | Answer |
| --- | --- |
| `'order-42/receipt'`, `'a:b_c.d~e'`, `'k'.repeat(256)` | accepted |
| `''`, `'k'.repeat(257)`, `'order 42'`, `'commande-42-reçu'`, `'order-42\r\nX-Evil: 1'`, `42` | `MailRefused`: `send: idempotencyKey must be 1 to 256 visible ASCII characters, as order-42/receipt` |

A transport that deduplicates also refuses **a different message** under a
key it already delivered, with `MailRefused` — the memory mailer with
`send: idempotencyKey was already used for a different message — a key names one e-mail`,
Resend's transport with `send: Resend refused the message` on its `409`.
Sending it again fails again: give that e-mail its own key.

A retry from a queue, with the key the job carries:

```ts
import { MailFailure, type Mailer, type MailMessage } from '@softistx/mail';

// Yours: the queue that runs a job again later.
declare function retryLater(job: { message: MailMessage }, delaySeconds: number): Promise<void>;

export async function runSendJob(mailer: Mailer, job: { message: MailMessage }): Promise<void> {
	try {
		await mailer.send(job.message); // job.message.idempotencyKey was set when the job was queued
	} catch (error) {
		if (error instanceof MailFailure) return retryLater(job, 60); // the same key: delivered once, where the transport deduplicates
		throw error; // MailRefused: sending it again fails again
	}
}
```

## Retrying — `withRetry`

A `MailFailure` may be transient — a dropped connection, a provider's `5xx`,
an expired credential just rotated — and worth trying again; a `MailRefused`
never is. `withRetry(mailer, options)` wraps a `Mailer` so the first kind is
retried, with exponential backoff and full jitter, and the second reaches the
caller at once, unchanged:

```ts
import { type MailMessage, withRetry } from '@softistx/mail';
import { createResendMailer } from '@softistx/mail-resend';

declare const receipt: MailMessage;

const mailer = withRetry(createResendMailer({ apiKey: process.env.RESEND_API_KEY ?? '' }));

await mailer.send(receipt); // retries a MailFailure up to 5 times, by default
```

```ts
interface MailRetryOptions {
	readonly attempts?: number; // default 5, the first try included
	readonly baseDelayMs?: number; // default 200
	readonly maxDelayMs?: number; // default 30000 (30 s), also caps a provider's retryAfterMs
	readonly signal?: AbortSignal;
}

function withRetry(mailer: Mailer, options?: MailRetryOptions): Mailer;
```

> Before 0.9 `MailRetryOptions` was named `RetryOptions`; the old name was
> removed in 1.0. It collided with `@nxgt/httpyz`'s own `RetryOptions`.

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `attempts` | `number` | `5` | How many times `send` is tried in all, the first try included. `1` disables retrying |
| `baseDelayMs` | `number` | `200` | The delay before the first retry. Later ones double it, up to `maxDelayMs` |
| `maxDelayMs` | `number` | `30000` | The most any delay lasts: the backoff's growth and a provider's `retryAfterMs` |
| `signal` | `AbortSignal` | none | Stops retrying: the pending wait rejects with `signal.reason`, and no further attempt is made |

**The backoff is exponential with full jitter**: before retry number `n`
(`1`, `2`, …), the wait is `random() * min(maxDelayMs, baseDelayMs * 2 ** (n - 1))`
— a random value between `0` and the cap, so many callers retrying at once do
not all retry at the same moment.

### Idempotency, generated once per send

A message with no `idempotencyKey` of its own gets one — `crypto.randomUUID()`,
generated **once** for this logical send, and reused on every retry of it, so
a transport that deduplicates (`@softistx/mail-resend`) delivers the e-mail once
however many attempts it took. A message that already carries a key keeps it
untouched:

```ts
import type { Mailer } from '@softistx/mail';

declare const mailer: Mailer; // wrapped in withRetry

// No idempotencyKey: withRetry generates one and reuses it on every retry.
await mailer.send({ to: 'ada@example.test', subject: 'Hello', html: '<p>Hello</p>', text: 'Hello' });

// A key of your own: kept as is, retried under it.
await mailer.send({
	to: 'ada@example.test',
	subject: 'Your receipt',
	html: '<p>Thank you for your order.</p>',
	text: 'Thank you for your order.',
	idempotencyKey: 'order-42/receipt',
});
```

**SMTP ignores the key outright** — it has no such mechanism, generated or
not — so a message sent twice over SMTP is delivered twice. This matters most
for an **ambiguous** SMTP failure: a timeout while waiting for the response to
the `DATA` command, after the message itself was already transmitted. The
server may have accepted it, or the connection may have dropped before its
answer arrived — nothing tells the two apart. `@softistx/mail-smtp` throws
`MailFailure` for it, exactly as for a connection that never reached the
server at all: **nothing is known to have been sent** is the honest answer
either way, and treating it as a hard failure that must not be retried would
leave a real outage unrecovered. `withRetry` therefore retries an ambiguous
SMTP failure like any other `MailFailure`, and accepts the small chance of a
duplicate e-mail as the cost of retrying at all over a protocol with no
idempotency of its own. Pass `attempts: 1` to a mailer built on SMTP to turn
retrying off instead, if that risk is not acceptable for what it sends.

### Exhaustion — the last `MailFailure`, with `attempts`

Once every attempt has failed, `withRetry` throws the **last** `MailFailure`
it caught — still `instanceof MailFailure`, its `cause` still the transport's
own error — with `attempts` added, the number of tries made:

```ts
import { MailError, MailFailure, type Mailer, type MailMessage, type RetryExhausted } from '@softistx/mail';

declare const mailer: Mailer; // wrapped in withRetry
declare const receipt: MailMessage;

try {
	await mailer.send(receipt);
} catch (error) {
	if (error instanceof MailFailure) {
		const attempts = (error as RetryExhausted).attempts;
		console.error(`send failed after ${attempts} attempts`, error.cause);
	}
	if (!(error instanceof MailError)) throw error;
	// tell the caller the e-mail did not go out
}
```

`RetryExhausted` is `MailFailure & { readonly attempts: number }` — still a
`MailFailure`, `instanceof` and all, with `attempts` added; it is not a class
of its own.

### A provider's own retry-after

A `MailFailure` may carry `retryAfterMs` — a number of milliseconds, typically
read from a provider's `Retry-After` header on a rate limit. `withRetry`
honours it instead of the computed backoff, for that one wait, when it is
present and a non-negative, finite number — **capped at `maxDelayMs`**, so a
caller bounds every wait (a provider asking for ten minutes is waited on for
30 s by default, or for `maxDelayMs`, and the retry may be refused again).
`@softistx/mail-bumail` sets it on a rate limit; another transport can, from
its own answer. Nothing here reads a header for you.

### Abort

`signal` stops retrying between attempts — the pending wait rejects with
`signal.reason`, and `send` never tries again. A `send` already in flight is
not cancelled: the `Mailer` port takes no signal, so an attempt under way
runs to its own conclusion regardless. A `signal` already aborted when `send`
is called rejects at once, with `signal.reason`, before the wrapped mailer is
ever called — zero attempts, not one.

```ts
import type { Mailer, MailMessage } from '@softistx/mail';

declare const mailer: Mailer; // wrapped in withRetry, with { signal: controller.signal }
declare const controller: AbortController;
declare const receipt: MailMessage;

setTimeout(() => controller.abort(), 5000); // give up on retrying after 5 s

await mailer.send(receipt); // rejects with the abort reason once it fires
```

### A durable outbox is not this package's job

`withRetry` retries **within one call**: the process stays up, and the
message stays in memory between attempts. It is not a queue — a crash between
attempts loses the send outright, whatever `attempts` was set to. A message
that must survive a restart, or retry for longer than a process runs, needs a
place of its own to live: a durable outbox, kept by the project, not by this
package.

**The pattern**, generic — a database row per send, and a job that reads it:

```ts
import { MailFailure, type Mailer, type MailMessage } from '@softistx/mail';

// Yours: one row per send, its own idempotencyKey generated once, when it is
// first queued — never regenerated by a retry.
interface OutboxRow {
	readonly id: string;
	readonly message: MailMessage; // idempotencyKey already set
	readonly attempts: number;
	readonly nextAttemptAt: Date;
}

declare function dueRows(): Promise<readonly OutboxRow[]>; // your storage
declare function markSent(id: string): Promise<void>;
declare function markFailed(id: string, attempts: number, retryInSeconds: number): Promise<void>;
declare function markRefused(id: string): Promise<void>; // sending it again would fail again

// Run on a schedule (a cron job, a queue worker) — not a loop in the process.
export async function runOutbox(mailer: Mailer): Promise<void> {
	for (const row of await dueRows()) {
		try {
			await mailer.send(row.message); // the row's own idempotencyKey, stable across runs
			await markSent(row.id);
		} catch (error) {
			if (error instanceof MailFailure) {
				await markFailed(row.id, row.attempts + 1, 60 * 2 ** row.attempts); // your own backoff, across runs
			} else {
				await markRefused(row.id); // MailRefused: no further run will help
			}
		}
	}
}
```

`withRetry` and an outbox are not mutually exclusive: wrapping the mailer the
outbox's job calls still smooths over a short outage within one run, while the
outbox is what survives the process going away between runs.

## Sending many at once — `sendBatch`

`sendBatch(mailer, messages)` sends many messages and answers one result per
message, in the same order — **never a throw for one message's own
outcome**, unlike `send`:

```ts
import { sendBatch } from '@softistx/mail';
import type { Mailer, MailMessage } from '@softistx/mail';

declare const mailer: Mailer;
declare const messages: readonly MailMessage[];

const results = await sendBatch(mailer, messages);
results.forEach((result, index) => {
	if (result.status === 'sent') return;
	console.error(messages[index]?.subject, result.error.code, result.error.message);
});
```

```ts
type MailBatchResult =
	| { readonly status: 'sent'; readonly sentMail: SentMail }
	| { readonly status: 'refused'; readonly error: MailRefused }
	| { readonly status: 'failed'; readonly error: MailFailure };

function sendBatch(mailer: Mailer, messages: readonly MailMessage[]): Promise<readonly MailBatchResult[]>;
```

Every message is checked with `checkMessage` **before any of them is sent** —
a message near the end that is malformed is known from the start, and never
reaches the transport; the others are unaffected. **Nothing is silently
dropped**: `sendBatch` answers exactly one result per message given, in
order, never fewer. A bare `TypeError` — `messages` is not an array, or
`mailer` is not a `Mailer` — is the only way it throws, and only before
anything is attempted.

| Transport | What `sendBatch` does |
| --- | --- |
| `@softistx/mail-resend` | Calls Resend's `POST /emails/batch`, up to 100 messages per request — see [`@softistx/mail-resend`'s guide](https://github.com/softistx/mail/blob/develop/packages/mail-resend/docs/guide/setup.md#sendbatch) |
| `@softistx/mail-smtp` | No batching of its own: falls back to sending each message in turn over `send` — one by one, over whatever connection the transporter you configured pools |
| a `Mailer` with no `sendBatch` | The same fallback: one `send` per message, in order |

**A transport implements `sendBatch` only to use its provider's own
batching.** It is optional on the `Mailer` port: `sendBatch(mailer, messages)`
calls it when present, and otherwise sends each message in turn over `send` —
so it works with every `Mailer`, including a third-party one written before
this function existed.

### `withRetry` and `withMailTelemetry`

`withRetry(mailer)` passes a `sendBatch` through **untouched** when `mailer`
has one: no retry, no `idempotencyKey` added to a message that lacks its
own. A batch's own contract already answers a result per message instead of
throwing — retry the ones that come back `failed`, one by one, with `send`.

`withMailTelemetry(mailer, { transport })` gives a `sendBatch` its own span,
`mail.sendBatch` — one for the whole call, `mail.outcome: 'ok'` whenever the
call itself resolved (a `MailBatchResult` per message is the answer, not a
throw), with `mail.batch.sent_count`, `mail.batch.refused_count` and
`mail.batch.failed_count` alongside it. See [Observability](observability.md).

## Tags — labels for the provider

`tags` label a send where the provider shows or reports it — its dashboard,
its webhooks, its statistics — so you can count the password resets apart
from the receipts, or find every e-mail of one account. A record maps a name
to a value:

```ts
import type { Mailer } from '@softistx/mail';
import { createMailRenderer } from '@softistx/mail/renderer';

const mails = createMailRenderer({ dir: 'dist' });

export async function sendPasswordReset(mailer: Mailer, user: { id: string; email: string; plan: 'free' | 'enterprise' }, link: string): Promise<void> {
	await mailer.send({
		to: user.email,
		...mails.render('reset-password', { link }),
		tags: { category: 'passwordReset', plan: user.plan, account: user.id }, // user.id: letters, digits, _ or - only
	});
}
```

**The rule.** Each name and each value is 1 to 256 ASCII letters, digits, `_`
or `-` — the rule Resend and Amazon SES share, so a tag that passes is taken
by either. Names are yours: `camelCase`, as every key here, reads best, but
nothing enforces it. An empty record is the same as none.

**Never part of the e-mail.** A tag is metadata for the provider; the
recipient never sees it, and no transport writes it into the message:

| Transport | `tags` become |
| --- | --- |
| `@softistx/mail-resend` | Resend's `tags`, a list of `{ name, value }`: shown in its dashboard, sent with its webhook events. At most 75 per e-mail, as Resend allows — more is a `MailRefused` before anything is sent |
| `@softistx/mail-smtp` | nothing: SMTP has no tags, and the transport ignores them, as it ignores `idempotencyKey` |
| the memory mailer | kept on the message in `mailer.sent`, and part of what makes two messages the same under an `idempotencyKey` |

**Not personal data.** Tags land in the provider's logs and in every webhook
you receive: an id, a category, a plan — never an address, a name or a token.
The rule already refuses `@` and `.`, so an e-mail address cannot be a tag.

`checkMessage` refuses, naming the tag and never its value:

| Written | Answer |
| --- | --- |
| `tags: [{ name: 'category', value: 'receipt' }]` — Resend's wire format | a compile error; at run time `MailRefused`: `send: tags must be an object of names to values, as { category: 'receipt' }` |
| a name that is empty, over 256 characters, or holds a space, a `.` or a letter outside ASCII | `MailRefused`: `send: a tag name must be 1 to 256 ASCII letters, digits, _ or -` |
| `tags: { category: 'reçu' }`, `''`, `'ada@example.com'`, a number | `MailRefused`: `send: tag category must be 1 to 256 ASCII letters, digits, _ or -` |

## Scheduling — `scheduledAt`

`scheduledAt` sends the e-mail later instead of now, in place of a queue you
would otherwise build yourself:

```ts
import type { Mailer, Rendered } from '@softistx/mail';

export async function sendTrialEndingSoon(mailer: Mailer, user: { email: string }, rendered: Rendered, trialEndsAt: Date): Promise<void> {
	const scheduledAt = new Date(trialEndsAt.getTime() - 3 * 24 * 60 * 60 * 1000); // three days before it ends
	await mailer.send({ ...rendered, to: user.email, scheduledAt });
}
```

**`checkMessage` refuses it the same way on every transport**, so a message
that is accepted on one is accepted on any other:

| Written | Answer |
| --- | --- |
| a `Date` up to 30 days ahead | accepted |
| a `Date` a few seconds in the past | accepted — a small tolerance for clock skew between the caller and the transport |
| `'2027-01-01'`, a number, `new Date(Number.NaN)` | `MailRefused`: `send: scheduledAt must be a valid Date` |
| a `Date` more than a minute in the past | `MailRefused`: `send: scheduledAt is in the past` |
| a `Date` more than 30 days ahead | `MailRefused`: `send: scheduledAt is more than 30 days ahead — Resend's own limit` |

The 30-day bound is [Resend's own limit](https://resend.com/docs/dashboard/emails/schedule-email)
("Emails can be scheduled up to 30 days in advance"), held here for every
transport — not only Resend's — so a message built against `@softistx/mail`
alone is never accepted in testing and refused in production because the
transport changed.

**What each transport does with it:**

| Transport | Effect |
| --- | --- |
| `createMemoryMailer()` | Accepts it and records it on the message in `mailer.sent`. Included in the idempotency fingerprint: the same key rescheduled to a different moment is a `MailRefused`, as a different message under that key always is |
| `@softistx/mail-resend` | Sent as Resend's `scheduled_at`, ISO 8601 (`message.scheduledAt.toISOString()`). Resend answers an id right away; the e-mail itself goes out later. Cancel it with the mailer's own `cancel(messageId)`, or move it with `reschedule(messageId, scheduledAt)` — see [`@softistx/mail-resend`'s guide](https://github.com/softistx/mail/blob/develop/packages/mail-resend/docs/guide/setup.md#cancel-and-reschedule) |
| `@softistx/mail-smtp` | Refused with `MailRefused`: `send: scheduledAt is not supported — SMTP has no way to schedule a send, and sending it now would be wrong`. SMTP has no notion of a later send, and sending it at once instead would silently ignore what was asked |

**A transport that cannot schedule must refuse the message, never send it at
once**: the conformance suite's `send.scheduled` sends a message a day ahead
and requires one of the two — delivered with its `scheduledAt`, or a
`MailRefused` — and fails a transport that drops the field and sends
regardless.

## Errors

```ts
type MailErrorCode = 'MAIL_FAILED' | 'MAIL_REFUSED';

interface MailErrorOptions {
	readonly cause?: unknown; // the error that caused this one, typically the transport's
}

abstract class MailError extends Error {
	abstract readonly code: MailErrorCode;
	constructor(message: string, options?: MailErrorOptions);
}
class MailFailure extends MailError {
	readonly code: 'MAIL_FAILED';
}
class MailRefused extends MailError {
	readonly code: 'MAIL_REFUSED';
}
```

| Code | Class | When | Sending it again |
| --- | --- | --- | --- |
| `MAIL_FAILED` | `MailFailure` | The transport could not hand the e-mail over: a refused connection, a timeout, a 5xx from the provider, an expired credential. The transport's error is the `cause`. **Nothing is known to have been sent**: after a timeout or a dropped connection the provider may have taken it all the same | May work later — with an [`idempotencyKey`](#idempotency--sending-once), without a second delivery where the transport deduplicates. Never report it as sent |
| `MAIL_REFUSED` | `MailRefused` | The e-mail itself was refused, before or by the transport: no recipient, something that is not an address, a line break in the subject or a header, a reserved header, an attachment that is not bytes or is badly named, an unsubscribe URL that is not `https:` or holds a raw comma, a malformed idempotency key or one already used for a different message, or the provider answering that the message is malformed or too large | Fails again, unchanged |

`MailError` is **abstract**: catch it, test `instanceof MailError`, but
`new MailError(…)` does not compile — a bare one would pass a `code` check and
fail `instanceof MailFailure`. What is thrown is always one of the two
subclasses. `MailError` extends `Error`, not `TypeError`, so a `catch` needs no
ordering.
`code` is a union, so a `switch` over it is exhaustive: when a code is added, a
function like `statusOf` below stops compiling instead of answering
`undefined`.

```ts
import { MailError, type MailErrorCode, type Mailer, type MailMessage } from '@softistx/mail';

export function statusOf(code: MailErrorCode): number {
	switch (code) {
		case 'MAIL_FAILED':
			return 503;
		case 'MAIL_REFUSED':
			return 422;
	}
}

export async function sendOrRespond(mailer: Mailer, message: MailMessage): Promise<Response> {
	try {
		await mailer.send(message);
		return new Response(null, { status: 202 });
	} catch (error) {
		if (!(error instanceof MailError)) throw error;
		return Response.json({ code: error.code }, { status: statusOf(error.code) });
	}
}
```

**An error's `message` reports a shape, never a value.** It names where the
problem is — `send: to[1] is not an e-mail address` — and never the address,
the subject or a link: the link in a verification e-mail is a credential, and
an address is personal data. What the provider said is on `cause`, for your
logs.

A refusal that can only come from how the application was wired — a bad option
passed to a transport's factory — is a bare `TypeError`. No request handler
should answer one, so none needs to tell it apart.

### `transportCode` — why, without the message

`MailRefused` and `MailFailure` carry an optional, readonly `transportCode`: a short
code the transport sets so an application can tell a refusal or a failure
apart without reading the message text. It is `undefined` when the transport
has none. It holds up to 64 characters of `A-Z a-z 0-9 _ . -` (anything else
is dropped when the error is built). The pattern rules out free text,
addresses and URLs, but not a key: a transport passes only a fixed provider
code, never a message or a value taken from the request. `MAIL_TRANSPORT_CODE_PATTERN`
is exported.

| Transport | `transportCode` |
| --- | --- |
| `@softistx/mail-bumail` | bumail's GraphQL error code (`SEND_DOMAIN_UNVERIFIED`), else `GRAPHQL_ERROR` (a GraphQL error at HTTP 200 with no usable code) or `HTTP_<status>` (`HTTP_503`); `ETIMEDOUT` for a timeout, `ECONNECTION` when unreachable, `SEND_REFUSED` for a `REFUSED` status, `NO_SEND_ID` for an answer with no id |
| `@softistx/mail-smtp` | `SMTP_<reply code>` (`SMTP_550`), else nodemailer's error code (`ESOCKET`, `ECONNECTION`, `ETIMEDOUT`, `EAUTH`) |
| `@softistx/mail-resend` | Resend's error name (`validation_error`), or `HTTP_<status>` |
| all three | `NO_SENDER` when there is no `from` and no default sender |

```ts
try {
	await mailer.send(message);
} catch (error) {
	if (error instanceof MailRefused && error.transportCode === 'SEND_DOMAIN_UNVERIFIED') {
		// tell the operator to verify the domain
	}
}
```

`mail-resend`'s `MailScheduleRefused` (`cancel`, `reschedule`) carries no transportCode.

[`probeMailer`](probing.md) returns it as `transportCode`, absent when there is none. Pass
`{ transportCode }` to `new MailFailure(message, { cause, transportCode })` in your own
transport; the conformance suite checks it is absent or matches the pattern.

## A realistic case — a sign-up handler

The account is created whatever happens to the e-mail; what the visitor is told
depends on whether the e-mail left:

```ts
import { MailError, type Mailer } from '@softistx/mail';
import { type MailRenderer } from '@softistx/mail/renderer';

// Yours: your user store, your token issuer.
declare function createUser(email: string): Promise<{ id: string; email: string; name: string }>;
declare function issueVerificationToken(userId: string): Promise<string>;

export function signUpHandler(mailer: Mailer, mails: MailRenderer) {
	return async (request: Request): Promise<Response> => {
		const { email } = (await request.json()) as { email: string };
		const user = await createUser(email);
		const token = await issueVerificationToken(user.id);
		const link = `https://app.example.com/verify?token=${encodeURIComponent(token)}`;

		try {
			// Inside the try: render throws MailRefused for a link that is not a safe URL.
			await mailer.send({ to: user.email, ...mails.render('verify-email', { name: user.name, link }) });
		} catch (error) {
			if (!(error instanceof MailError)) throw error;
			// MAIL_FAILED: offer "send it again" later. MAIL_REFUSED: the address is unusable.
			return Response.json({ userId: user.id, emailSent: false, code: error.code }, { status: 201 });
		}
		return Response.json({ userId: user.id, emailSent: true }, { status: 201 });
	};
}
```

## See also

- [Rendering](rendering.md) — filling a Maizzle build into the `Rendered` a message spreads.
- [Testing](testing.md) — the memory mailer, and making a send fail on purpose.
- [Locales](locales.md) — choosing the locale an e-mail is rendered in.
- [Writing a transport](transports.md) — implementing the port.
- [Troubleshooting](../troubleshooting.md) — each error message, its cause and
  its fix.
