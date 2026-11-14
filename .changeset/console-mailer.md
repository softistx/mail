---
'@softistx/mail': minor
---

`createConsoleMailer({ log?, revealTokens?, tokenParams? })`: a `Mailer` that prints each mail's recipients, subject and text instead of sending it, for development without an SMTP server, and answers `console-n` ids. The value of a link's `ticket` or `token` query (names configurable) prints as `<hidden>` unless `revealTokens` is true, which is the default under `NODE_ENV=development` alone. `redactTokens(text, names?)` is exported beside it (#158).
