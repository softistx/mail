---
'@softistx/mail-smtp': minor
---

nodemailer 11 is accepted as a peer (`>=7.0.0 <12`).

nodemailer 11 [reads an address only when all of it is one](https://nodemailer.com/guides/upgrading-to-v11):
some that `checkMessage` lets through, such as `a(b@example.com`, are now
refused before the server is asked. As a sender or a recipient, the send ends
in `MailRefused`. As `replyTo`, nodemailer sends the message without a
`Reply-To` header.
