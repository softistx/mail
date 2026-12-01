---
'@softistx/mail-smtp': patch
'@softistx/mail': patch
---

Document and pin that `probeMailer` reports an unreachable SMTP server (connection refused, `ESOCKET`) as `kind: 'failed'` (`MailFailure`), and that a probe with no sender anywhere is `kind: 'refused'` before any connection is made, which is what looked like a refused connection. Two mail-smtp specs pin both, and the probing guide and the mail-smtp troubleshooting page say so.
