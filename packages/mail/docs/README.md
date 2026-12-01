# @softistx/mail — documentation

The [README](../README.md) shows that it works; these pages show how, one area
at a time, with an example for every option. The words they use — e-mail,
mailer, transport, hand-over, refusal, failure — are defined once, in the
[vocabulary](https://github.com/softistx/mail/blob/develop/docs/vocabulary.md).

| Page | Read it when |
| --- | --- |
| [Rendering](guide/rendering.md) | You are turning a Maizzle build of `@softistx/mail-i18n` into an e-mail with `createMailRenderer`: its options, which builds it reads (`MANIFEST_FORMAT`), typing it with the build's `MailEmails`, choosing the locale, escaping, URL variables, deploying the build, and every error |
| [Sending](guide/sending.md) | You are calling `mailer.send`: the `MailMessage` shape, addresses, headers, one-click unsubscribe with `listUnsubscribe` (the headers, DKIM, the endpoint) and its signed token with `signUnsubscribeToken` and `verifyUnsubscribeToken`, attachments, the idempotency key, retrying a `MailFailure` with `withRetry`, sending many at once with `sendBatch`, scheduling a send with `scheduledAt`, what `send` answers, and turning `MailFailure` and `MailRefused` into a response |
| [Testing](guide/testing.md) | You are testing code that sends e-mail with `createMemoryMailer`: reading the outbox and its attachments, making a send fail, counting attempts, a retry under an idempotency key, a scheduled send's `scheduledAt`; and `createConsoleMailer`, which prints mail in development and hides links' tokens |
| [Proving a transport sends](guide/probing.md) | You want to prove a configured transport sends, with `probeMailer`: its three outcomes, what the result never holds, and the app-side `mail:probe <to>` script (`MAIL_TRANSPORT` `api` or `smtp`) |
| [Locales](guide/locales.md) | You are choosing the locale an e-mail is rendered in, with `pickLocale` and `parseAcceptLanguage` |
| [Writing a transport](guide/transports.md) | You are implementing the `Mailer` port for a provider — the idempotency key and scheduling included, `sendBatch` optional — and running `@softistx/mail/conformance` against it |
| [Observability](guide/observability.md) | You are tracing a `Mailer` or a `MailRenderer` with `withMailTelemetry` and `withMailRendererTelemetry`: the attributes, what is never recorded, the outcome rule, and composing with a retry decorator |
| [Delivery events](guide/events.md) | You are handling what a provider reports after `send` — delivered, bounced, complained, delayed, opened, clicked — the `MailEvent` shape, `MailWebhookRefused`, and mapping a second provider's webhook |
| [Troubleshooting](troubleshooting.md) | You have an error message and want its cause and its fix |
| [Roadmap](roadmap.md) | You want to know what is coming, what shipped, and what is deliberately not planned |
