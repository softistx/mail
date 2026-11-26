---
'@softistx/mail-bumail': minor
---

A refused service key or account (HTTP 401, `UNAUTHENTICATED`, `FORBIDDEN`) and a key without the send scope (`SEND_SCOPE_REQUIRED`) are now a `MailRefused` whose message says the key was refused and that retrying will not help, instead of a retryable `MailFailure`. `cause` keeps the status and code. Migration: a caller that caught `MailFailure` for a bad key or a missing send scope now gets `MailRefused`, and `withRetry` no longer retries it.
