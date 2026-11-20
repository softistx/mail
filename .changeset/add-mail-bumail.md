---
'@softistx/mail-bumail': major
---

New package: a bumail transport for `@softistx/mail`. `createBumailMailer({ url, key })` sends each message through bumail's GraphQL `sendEmail` mutation with a bearer key, throws the peer's `MailFailure` and `MailRefused` (keeping the `SEND_*` code and `retryAfterMs`), refuses `scheduledAt` and inline images, and passes the conformance suite. `@softistx/mail-bumail/webhooks` verifies bumail's Standard Webhooks signature with Web Crypto only, maps delivery events to `MailEvent`, and reads `email.received` as a typed `InboundEmail`.
