---
'@softistx/mail': minor
'@softistx/mail-bumail': minor
'@softistx/mail-smtp': minor
'@softistx/mail-resend': minor
---

`MailRefused` and `MailFailure` carry an optional, readonly `transportCode` (up to 64 characters of `A-Za-z0-9_.-`: no free text, address or URL; a transport passes only a fixed provider code, never a message or a value), and `@softistx/mail` exports `MAIL_TRANSPORT_CODE_PATTERN`. `probeMailer` returns `transportCode` when set, read from `error.transportCode` first, then from the `cause`'s `code`, and checked against the pattern. `mail-bumail` sets bumail's error code or `HTTP_<status>`, `mail-smtp` `SMTP_<reply code>` or nodemailer's error code, `mail-resend` Resend's error name or `HTTP_<status>`; a missing sender gives `NO_SENDER`. The conformance suite gains `probe.transportCode`.
