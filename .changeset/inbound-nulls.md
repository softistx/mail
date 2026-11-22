---
'@softistx/mail-bumail': patch
---

`parseInboundEmail` and `verifyInbound` (`./webhooks`) no longer answer `null` for two valid `email.received` payloads: a bounce, whose `envelope.from` is `''` (the null reverse-path), and an e-mail with an attachment whose `filename` is `null` or absent (a MIME part that names no file). The empty sender is kept as `''`, and an unnamed attachment reads `filename: ''`, so no type changes. Every other refusal stays (a missing `envelope.to`, an attachment without `contentType`, `size` or `url`, a `filename` that is not a string, `null` or absent).
