---
'@softistx/mail': minor
'@softistx/mail-bumail': minor
'@softistx/mail-smtp': minor
'@softistx/mail-resend': minor
---

`MailRefused` and `MailFailure` carry an optional, non-secret `reason` (up to 64 characters of `A-Za-z0-9_.-`: no free text, address or URL; a transport passes only a fixed provider code), exported `MAIL_REASON_PATTERN`, and `probeMailer` returns it as an optional `reason`. `mail-bumail` sets bumail's error code or `HTTP_<status>`, `mail-smtp` `SMTP_<reply code>` or nodemailer's error code, `mail-resend` Resend's error name or `HTTP_<status>`; a missing sender gives `NO_SENDER`. The conformance suite checks it.
