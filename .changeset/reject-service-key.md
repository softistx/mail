---
'@softistx/mail-bumail': patch
---

A rejected service key (HTTP 401, `UNAUTHENTICATED` or `FORBIDDEN`) is now a `MailRefused` with a message saying the key was rejected and that retrying will not help, instead of a retryable `MailFailure`. `cause` keeps the status and code.
