# @softistx/mail-resend — documentation

The [README](../README.md) shows that it works; these pages show how, one area
at a time, with an example for every option. The words they use — e-mail,
mailer, transport, hand-over, refusal, failure — are defined once, in the
[vocabulary](https://github.com/softistx/nxgt-mail/blob/develop/docs/vocabulary.md).

| Page | Read it when |
| --- | --- |
| [Setting up](guide/setup.md) | You are wiring `createResendMailer`: the key, the default sender, a proxy or another `baseUrl`, your own `fetch`, the timeout, the request each message becomes — tags, inline images and `scheduledAt` included — the idempotency key, sending many at once with `sendBatch`, and cancelling or rescheduling a message with `cancel` and `reschedule` |
| [Errors](guide/errors.md) | You are handling what `send`, `sendBatch`, `cancel` and `reschedule` throw: which Resend answers are a `MailRefused`, which a `MailFailure`, which a `MailScheduleRefused` and its `code`, what is on `cause`, and every `TypeError` at wiring |
| [Testing](guide/testing.md) | You are testing the transport against a local server answering as Resend does, with `describeMailer` — or an application that uses it |
| [Webhooks — delivery events](guide/webhooks.md) | You are wiring `createResendWebhook` from `@softistx/mail-resend/webhooks`: verifying Resend's signature, what `verify` answers, secret rotation, and every refusal |
| [Troubleshooting](troubleshooting.md) | You have an error message and want its cause and its fix |
| [Roadmap](roadmap.md) | You want to know what is coming, what shipped, and what is deliberately not planned |
