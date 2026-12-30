---
name: use-mail
description: >-
  Wire and use the @softistx mail packages in an application: pick the package
  by need (Maizzle project config, i18n, components, ready e-mails, renderer,
  SMTP, Resend or bumail transport), install the right peers and keep the
  contract. This is the index: the packages ship the detail. Use when an app
  depends on any @softistx/mail or @softistx/mail-* package; when it adds or
  changes a transactional e-mail, a transport or a delivery webhook; or when an
  error mentions MailRefused, MailFailure, createMailRenderer or mail-manifest.
---

# Skill: Use the mail packages

This skill is the index: which package and where its pages are. The detail
lives in what each package ships, and **the installed copy is the one that
matches the app's version**. Read it there, never from memory.

```
node_modules/@softistx/<pkg>/README.md                    read before writing code
node_modules/@softistx/<pkg>/docs/README.md               every guide, and when to read it
node_modules/@softistx/<pkg>/docs/troubleshooting.md      an error, with its fix
```

Pick the package by need:

| Need | Package | Read first |
| --- | --- | --- |
| Send, render a build, delivery events, test mailers | `@softistx/mail` | `docs/guide/sending.md`, `docs/guide/rendering.md` |
| Send through SMTP on a nodemailer transporter | `@softistx/mail-smtp` | `docs/guide/setup.md` |
| Send through Resend | `@softistx/mail-resend` | `docs/guide/setup.md` |
| Send through the bumail Mail API | `@softistx/mail-bumail` | `docs/guide/setup.md` |
| Maizzle project config and plugins | `@softistx/mail-config` | `docs/guide/config.md` |
| Catalogues, `t()` in templates, the manifest | `@softistx/mail-i18n` | `docs/guide/templates.md` |
| `Nx*` components and the theme | `@softistx/mail-ui` | `docs/guide/plugin.md` |
| Ready-made e-mails | `@softistx/mail-presets` | `docs/guide/presets.md` |

`references/packages.md` (generated) lists every package with its entry points,
peers and the docs it ships.

A Maizzle project (config, i18n, ui, presets) writes a build; the running app
reads it with `@softistx/mail/renderer` and hands the result to one transport.
