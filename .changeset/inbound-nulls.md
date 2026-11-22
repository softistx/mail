---
'@softistx/mail-bumail': patch
---

`parseInboundEmail` and `verifyInbound` (`./webhooks`) no longer answer `null` for two valid `email.received` payloads: a bounce or an auto-reply, whose `envelope.from` is `''` (the null reverse-path), and a mail with an attachment whose `filename` is `null` (a MIME part that names no file). The empty sender is kept as `''`, and `InboundAttachment.filename` is now typed `string | null`: code that passed it where a `string` is required must handle `null`. Every other refusal stays (a missing `envelope.to`, an attachment without `contentType`, `size` or `url`, a `filename` that is neither a string nor `null`).
