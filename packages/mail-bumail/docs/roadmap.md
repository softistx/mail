# Roadmap

## Now

Nothing in progress.

## Next

- Scheduled send and inline images, once bumail's `sendEmail` takes them.
- Tags, once `sendEmail` takes them.

## Not planned

- A bulk request: `sendBatch` stays sequential until bumail has a batch mutation.

## Shipped

- **Key probe** — `probeKey` and `answerOf`; `withRetry` caps a rate limit's wait with `maxDelayMs`.
- **First release** — `createBumailMailer`, typed errors with `retryAfterMs`,
  and `./webhooks` with delivery events and inbound e-mail.
