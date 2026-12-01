# @softistx/mail-bumail — documentation

The [README](../README.md) shows that it works; these pages show how.

| Page | Read it when |
| --- | --- |
| [Setting up](guide/setup.md) | You are wiring `createBumailMailer`: the endpoint, the key, the default sender, the request a message becomes, idempotency, what is refused |
| [Errors](guide/errors.md) | You are handling what `send` throws: refusal or failure, the `SEND_*` codes, `retryAfterMs`, `answerOf`, `probeKey` |
| [Webhooks](guide/webhooks.md) | You are verifying bumail's signed webhooks, delivery events and inbound e-mail, secret rotation |
| [Testing](guide/testing.md) | You are testing the transport or an application that uses it |
| [Troubleshooting](troubleshooting.md) | You have an error message and want its cause and fix |
| [Roadmap](roadmap.md) | You want to know what is next |
