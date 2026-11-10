# Roadmap

Where `@softistx/mail-presets` is heading. A direction, not a commitment: there
are no dates here, and the version something shipped in is the only number.

## Now

Nothing yet.

## Next

Nothing yet.

## Later

Nothing yet. A request is welcome as an
[issue](https://github.com/softistx/nxgt-mail/issues).

## Not planned

- **E-mails in a brand of ours** — a preset carries no brand and no colours
  of its own: your project builds it with your `ui({ brand, theme })`. The
  samples use the brand `Acme` only to be looked at.
- **Built HTML to send as is** — `samples/` lives in the repository and is
  not in the package. Sending the samples would send someone else's brand; a
  preset is built by your project, with `maizzle build`.
- **Options to patch a preset** — a preset is changed the way any template is:
  your template of the same name replaces it, and your catalogue overrides its
  messages. There is no per-preset option to learn.

## Shipped

The last ten, newest first, each with the version it came in. Everything
before is in the [CHANGELOG](../CHANGELOG.md).

- **A preheader per send** ([#152](https://github.com/softistx/nxgt-mail/issues/152)) —
  every preset takes `preheader` as an optional variable at send time; the
  catalogue's preheader stays the default.
- **Modern look** ([#127](https://github.com/softistx/nxgt-mail/issues/127)) —
  every preset sets its `kind` (`security`, `success` or `action`) for the
  badge at the top of the card, says why it came with a `<name>.reason`
  message (the opt-in `presetReasons`, `en` and `fr`), and has tighter copy: titles of six words or
  fewer and a body of one or two short sentences. Security notices use the
  amber `NxAlert variant="security"`. Third slice,
  [#130](https://github.com/softistx/nxgt-mail/issues/130).

- **`confirm-new-email`, v1.2.0** — a link e-mailed to the new address when a
  user changes the e-mail of their account: the account moves only once the
  link is clicked. `name`, `link` and `expiresIn`, as `verify-email`, with a
  caption saying that nothing changes if it was not them. It is not
  `email-changed`, the notice sent to the former address. `PRESETS` now lists
  sixteen names.
- **`confirm-action`, v1.1.0** — a one-time code e-mailed to confirm a
  sensitive action (step-up re-authentication): `name`, `code`, `expiresIn`
  and `link` to secure the account, with the "not you?" wording of the
  security presets. Generic, with no `action` variable. `PRESETS` now lists
  fifteen names.
- **A stable surface, v1.0.0** — semantic versioning from here: a new
  required variable or a renamed catalogue key waits for the next major. The
  `@softistx/mail-i18n` and `@softistx/mail-ui` peers move to `^1.0.0`, so upgrade
  the `@softistx/mail*` packages together. Nothing is
  removed or renamed.
- **`recovery-code-used`, v1.0.0** — a security notice for a spent
  second-factor recovery code: `name`, `when` and `recoveryCodesLeft` (text
  the sender writes, formatted in the recipient's language and plural rules —
  `recovery-code-used.codes-left` carries the ICU plural for it), and `link`
  to regenerate codes or secure the account. `PRESETS` now lists fourteen
  names.
- **Four more presets, v0.4.0** — `account-deleted` (accounts, with a
  required `expiresIn` for its restoration link), `two-factor-enabled` and
  `two-factor-disabled` (security), and `invitation-accepted` (lifecycle,
  tells the inviter). `PRESETS` now lists thirteen names.
- **`@softistx/mail-i18n` 0.5, v0.4.0** — the peer moves to `^0.5.0`, the version
  that gives every template `dir`. The e-mails do not change; a project
  building the presets in a right-to-left locale gets `NxLayout`'s and the
  other `@softistx/mail-ui` components' mirroring for free.
- **Messages under `kebab-case` keys, v0.3.0** — each preset's group is named
  after its file (`verify-email.*`, not `verifyEmail.*`), and the shared ones
  are `presets.link-expires`, `presets.code-expires`, `presets.link-fallback`
  and `presets.not-you`; an override under the old key is no longer read. The
  full list is in the [CHANGELOG](../CHANGELOG.md).
- **How long a link or a code lives, v0.2.0** — `verify-email`,
  `reset-password`, `magic-link`, `sign-in-code` and `invitation` take a
  required `expiresIn`, a duration your code writes in the recipient's
  language (`'1 hour'`, `'1 heure'`), and say
  `This link expires in {{ expiresIn }}.`,
  `This code expires in {{ expiresIn }}.` or
  `This invitation expires in {{ expiresIn }}.`, in the HTML and the text
  part.
  Breaking: a send without it no longer compiles against `MailEmails`, and
  throws [`render: <email> needs the variable expiresIn`](troubleshooting.md#render-reset-password-needs-the-variable-expiresin).
- **`@softistx/mail-ui` 0.2, v0.2.0** — the peer moves to `^0.2.0`, where a tag
  that resolves to no component fails the build, and the layout, content and
  details components come.
- **`@softistx/mail-i18n` 0.3, v0.1.2** — the peer moves to `^0.3.0`, the version
  that writes the manifest's `formatVersion`. The e-mails do not change.
- **`@softistx/mail-i18n` 0.2, v0.1.1** — the peer moves to `^0.2.0`, the version
  that writes its generated files under `.maizzle/emails/`. The e-mails and
  their output do not change.
- **Nine ready e-mails, v0.1.0** — `verify-email`, `reset-password`,
  `password-changed` and `email-changed` for accounts; `sign-in-code` and
  `magic-link` for passwordless sign-in; `new-sign-in` for security; `welcome`
  and `invitation` for the lifecycle. Each is a template of `@softistx/mail-ui`
  components with its messages in `en` and `fr`, and leaves the values only
  known at send time (`{{ name }}`, `{{ link }}`, …) as placeholders.
