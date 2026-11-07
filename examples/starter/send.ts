/**
 * Renders the built e-mails in every locale and sends them to a memory
 * mailer: what the code that sends does in your application, with no
 * network. Run it after `maizzle build`, from this folder:
 *
 *   bun run build && bun run send
 *
 * In production, `mailer` is a transport's — `@softistx/mail-smtp` or
 * `@softistx/mail-resend` — and the locale comes from the recipient.
 */
import { createMemoryMailer } from '@softistx/mail';
import { recolor } from '@softistx/mail/brand-color';
import { createMailRenderer } from '@softistx/mail/renderer';
import type { MailEmails } from './generated/mail'; // written by each `maizzle build`, git-ignored

const mails = createMailRenderer<MailEmails>({ dir: 'dist' }); // reads dist/ now, or throws
const mailer = createMemoryMailer();

// The brand colour is chosen at send time, here a constant; in production it
// is the sender's own. The build left colour slots (`BRAND_COLOR_AT_SEND`).
const colored = <T extends { html: string }>(rendered: T): T => ({
	...rendered,
	html: recolor(rendered.html, '#0f766e'),
});

// How long the link or the code stays valid, in the recipient's language
// ('1 hour', '1 heure'): the build cannot write a value it does not have.
const duration = (locale: string, value: number, unit: 'minute' | 'hour') =>
	new Intl.NumberFormat(locale, {
		style: 'unit',
		unit,
		unitDisplay: 'long',
	}).format(value);

for (const locale of mails.locales) {
	await mailer.send({
		to: { name: 'Ada Lovelace', address: 'ada@example.com' },
		from: 'noreply@acme.example',
		...colored(
			mails.render(
				'verify-email',
				{
					name: 'Ada <3',
					link: 'https://acme.example/verify?token=abc',
					expiresIn: duration(locale, 15, 'minute'),
				},
				{ locale },
			),
		),
	});
	await mailer.send({
		to: 'ada@example.com',
		from: 'noreply@acme.example',
		...colored(
			mails.render(
				'sign-in-code',
				{ code: '621739', expiresIn: duration(locale, 1, 'hour') },
				{ locale },
			),
		),
	});
}

for (const sent of mailer.sent) {
	console.log(sent.subject);
}

// What CI holds: every e-mail in every locale, each filled and escaped.
const subjects = new Set(mailer.sent.map((sent) => sent.subject));
if (mails.locales.length < 2 || subjects.size !== mails.locales.length * 2) {
	throw new Error('send: expected one distinct subject per e-mail and locale');
}
for (const sent of mailer.sent) {
	if (sent.html.includes('{{') || sent.text.includes('{{')) {
		throw new Error('send: a placeholder was left unfilled');
	}
	if (sent.subject.startsWith('Confirm') && !sent.html.includes('Ada &lt;3')) {
		throw new Error('send: the name was not HTML-escaped');
	}
}
