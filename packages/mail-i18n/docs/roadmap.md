# Roadmap

Where `@softistx/mail-i18n` is heading. A direction, not a commitment: there are
no dates here, and the version something shipped in is the only number.

## Now

Nothing between releases.

## Next

Nothing yet.

## Later

Nothing yet. A request is welcome as an
[issue](https://github.com/softistx/nxgt-mail/issues).

## Not planned

- **Answering the key on a missing message** — `@nxgt/i18n` answers the key
  when a message is missing; here a missing key, a language with no catalogue
  or a formatting failure throws, in templates and in `createTranslator`
  alike. An e-mail must never go out with `verify-email.title` or `{link}` in
  it, so the failure belongs at build time.
- **A template engine at run time** — templates are built by `maizzle build`;
  at send time only `{{ name }}` placeholders are filled in the built files.
  No Handlebars, no MJML, no Maizzle in your server.
- **One HTML file per language, written by hand** — one template per e-mail,
  its text keys into catalogues; building one file per locale is this
  plugin's job.
- **A translation-management integration** — the catalogues are JSON files in
  your project, in the `@nxgt/i18n` layout; syncing them with a translation
  service is left to your own tooling.

## Shipped

The last ten, newest first, each with the version it came in. Everything
before is in the [CHANGELOG](../CHANGELOG.md).

- **Optional variables** — `placeholder(name, fallback)` gives a variable a
  default text, recorded per locale in the manifest (format 2) and typed as optional.
- **`has(key)` in templates** — a component or template can ask whether the
  catalogues have a key in the template's locale, and write a line only when
  they do, instead of catching the failure `t` raises for an unknown key.

- **A stable surface, v1.0.0** — semantic versioning from here: a breaking
  change waits for the next major. The `@softistx/mail-config` peer moves to
  `^1.0.0`, so upgrade the `@softistx/mail*` packages together. No API change,
  and the manifest stays format 1: a build made by any earlier version still
  reads with `@softistx/mail` 1.x.
- **Catalogues split into folders, and `messages` from a module, v0.6.0** —
  `<dir>/<locale>/**/*.json` is read beside `<dir>/<locale>.json`, a file's
  path a key prefix (`en/mails.json` is `mails.*`); `messages` names a module
  whose default export is the resources object, instead of `dir` — `i18n()`
  then answers a `Promise<MailPlugin>`, `await`ed in `maizzle.config.ts`. Read
  with `@softistx/i18n-vue`'s own shared loader.
- **`dir` beside `locale`, v0.5.0** — every template gets `dir`, `'ltr'` or
  `'rtl'`, derived from its locale with the runtime's own `Intl.Locale`
  (Bun's `getTextInfo()`, Node's `textInfo`) and a fallback list of
  right-to-left scripts. `localeDirection(locale)` is exported for use
  outside a template. See `@softistx/mail-ui`'s
  [Right-to-left languages](../../mail-ui/docs/guide/right-to-left.md).
- **`kebab-case` catalogue keys, v0.4.0** — a key segment may be
  `kebab-case` (`verify-email.title`) as well as `camelCase`; `kebab-case` is
  the convention. A template's messages are grouped under its file name as it
  is (`verify-email`), no longer converted to `camelCase`. Arguments stay
  `camelCase`, and the manifest's format does not change.
- **Docs note `@softistx/mail-ui`'s build check, v0.3.1** — with `ui()` in the
  plugins, a tag that resolves to no component fails the build, naming the
  tag and the file.
- **The manifest's format, versioned, v0.3.0** — `mail-manifest.json` starts
  with `formatVersion`, `MANIFEST_FORMAT` is exported, and the format changes
  only with the manifest's shape: any later `@softistx/mail` 0.x reads the build.
  The `@softistx/mail-config` peer moves to `^0.2.0`.
- **The wrappers under `.maizzle/emails/`, v0.2.0** — the files generated per
  template and locale move from `.maizzle/i18n/` to `.maizzle/emails/`, so
  `maizzle serve` lists the e-mails under `.maizzle/emails/en` rather than a
  folder named after the plugin; `WRAPPERS_DIR` follows. The build output
  does not move. Delete the old `.maizzle/i18n/` after upgrading.
- **i18n as a plugin, v0.1.0** — `i18n({ locales, fallbackLocale })`, listed in
  `defineMailConfig`'s `plugins`: one template per e-mail, its text keys into
  `locales/<locale>.json` ICU catalogues, and one output per locale from a
  single `maizzle build` — `dist/<locale>/<template>.html`, or
  `dist/<template>.<locale>.html` with `layout: 'flat'`. `maizzle serve` lists
  every locale, and picks up a template added or removed.
- **Catalogues checked at build time, v0.1.0** — a missing or broken catalogue, a key
  that is not camelCase, a message that does not parse, a key missing in one
  locale, an argument a translation invents or types differently: the build
  fails, naming the locale and the key.
- **`t`, `locale` and `placeholder` in templates, v0.1.0** — `{{ t('verifyEmail.title')
  }}` translates in the template's locale, and fails the build on an unknown
  key or a wrong, missing or unused argument; `placeholder('name')` writes
  `{{ name }}` for a value only known at send time, and can be passed as an
  ICU argument.
