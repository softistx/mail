# @nxgt/mail-i18n

## 1.3.7

### Patch Changes

- [#234](https://github.com/softistx/mail/pull/234) [`3b22070`](https://github.com/softistx/mail/commit/3b220709dc4af06803e6dc1462ffd908be320e2c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The types resolve under `moduleResolution: "nodenext"` as well as `"bundler"`: `@softistx/i18n-vue` moves to `^0.5.5`, whose declarations carry their extensions. The API does not change.

## 1.3.6

### Patch Changes

- [#232](https://github.com/softistx/mail/pull/232) [`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Declaration files are now written by Bun, and declaration maps (`.d.ts.map`) no longer ship; the API does not change. Their relative imports carry a `.js` extension. `moduleResolution: "nodenext"` still fails on the `@softistx/i18n-vue` dependency (0.5.4), so keep `"bundler"` for these two packages.

- [#231](https://github.com/softistx/mail/pull/231) [`1310a35`](https://github.com/softistx/mail/commit/1310a3560137307044ddb0a536af387e34044e58) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@formatjs/icu-messageformat-parser` moves to 3.5.24. Nothing to change in an application.

- [#230](https://github.com/softistx/mail/pull/230) [`d9b74ae`](https://github.com/softistx/mail/commit/d9b74aec0bbd7075f12534e2c807a61ee52811f6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Internal refactor of the i18n plugin's build hooks. No behaviour change.
- Updated dependencies [[`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63)]:
  - @softistx/mail-config@1.2.4

## 1.3.5

### Patch Changes

- [#221](https://github.com/softistx/mail/pull/221) [`72f89ca`](https://github.com/softistx/mail/commit/72f89ca00897eba8b1c7dd56b3d69af45ca8542e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump `@softistx/i18n-vue` to ^0.5.4.

## 1.3.4

### Patch Changes

- [#205](https://github.com/softistx/mail/pull/205) [`90e0d40`](https://github.com/softistx/mail/commit/90e0d407454c058db3179bb98def68e642c74c91) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Depend on `@softistx/i18n-vue` `^0.5.3` (was `^0.5.1`).

## 1.3.3

### Patch Changes

- [`f0f8158`](https://github.com/softistx/mail/commit/f0f815887846a231d609d7d24ef28a096344e09e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Published with public access on npmjs. mail-i18n, mail-presets and mail-ui still pull the private `@softistx/i18n-vue` until it goes public.
- Updated dependencies [[`f0f8158`](https://github.com/softistx/mail/commit/f0f815887846a231d609d7d24ef28a096344e09e)]:
  - @softistx/mail-config@1.2.2

## 1.3.2

### Patch Changes

- [#182](https://github.com/softistx/mail/pull/182) [`cd0fccf`](https://github.com/softistx/mail/commit/cd0fccf97d065065f7c99437b059e6501037a8c4) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Bump `@formatjs/icu-messageformat-parser` to 3.5.23.

## 1.3.1

### Patch Changes

- [#164](https://github.com/softistx/nxgt-mail/pull/164) [`f4bbf70`](https://github.com/softistx/nxgt-mail/commit/f4bbf70e0717b5f1094451fadef251ce4c30c5b5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The packages are now public on npmjs. They install with a plain `bun add`, with no registry to configure and no token to export.
  
  `@softistx/mail-i18n` now depends on `@softistx/i18n-vue` `^0.5.1`, the first version on npmjs (same code as 0.5.0), whose optional peers are intact, so no second `vue` is installed.
- Updated dependencies [[`f4bbf70`](https://github.com/softistx/nxgt-mail/commit/f4bbf70e0717b5f1094451fadef251ce4c30c5b5)]:
  - @softistx/mail-config@1.2.1

## 1.3.0

### Minor Changes

- [#153](https://github.com/softistx/nxgt-mail/pull/153) [`6978b9f`](https://github.com/softistx/nxgt-mail/commit/6978b9fbf2b3c5c9de6db9e8feb0b8055867bc61) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `placeholder(name, fallback?)`: with a fallback text, the variable is optional at send time. The build records it per locale in the manifest's new `defaults` field (manifest format 2, written only when a template gave one; a build without any stays format 1) and counts the placeholders inside it as variables, and `rendererTypes()` writes a variable with a default in every locale as optional. `MANIFEST_FORMAT` is now 2 ([#152](https://github.com/softistx/nxgt-mail/issues/152)).

## 1.2.0

### Minor Changes

- [#132](https://github.com/softistx/nxgt-mail/pull/132) [`03a5c76`](https://github.com/softistx/nxgt-mail/commit/03a5c76c11c337cd7344600b3b0b0fd2bbca9037) Thanks [@SteveGT96](https://github.com/SteveGT96)! - New `has(key)` in templates: `true` when `key` is a key of the catalogues in the template's locale, `false` otherwise, and it never throws. A component that writes a line only when the project has translated it uses it instead of catching the failure `t` raises for an unknown key.

### Patch Changes

- Updated dependencies [[`03a5c76`](https://github.com/softistx/nxgt-mail/commit/03a5c76c11c337cd7344600b3b0b0fd2bbca9037)]:
  - @softistx/mail-config@1.2.0

## 1.1.1

### Patch Changes

- [#124](https://github.com/softistx/nxgt-mail/pull/124) [`c338567`](https://github.com/softistx/nxgt-mail/commit/c3385679a1efc0fbb6679da42d6bdc0eac801b9a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Depend on `@softistx/i18n-vue` ^0.5.0 (the renamed `@nxgt/i18n-vue`, same code) instead of `@nxgt/i18n-vue` ^0.4.0. Consumers install it from the `@softistx` scope on GitHub Packages. Installing it needs a token with `read:packages` on the softistx organisation (see the package's Install section).

## 1.1.0

### Minor Changes

- [#120](https://github.com/softistx/nxgt-mail/pull/120) [`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/mail-i18n` (npm) to `@softistx/mail-i18n` on GitHub Packages, private. Nothing in the API changed (the renderer-types file an older build wrote, headed `@nxgt/mail-i18n`, is still recognised as the plugin's own): replace `@nxgt/mail-i18n` with `@softistx/mail-i18n` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`. `@nxgt/mail-i18n` gets no new version.

### Patch Changes

- Updated dependencies [[`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5)]:
  - @softistx/mail-config@1.1.0

## 1.0.2

### Patch Changes

- [#102](https://github.com/softistx/nxgt-mail/pull/102) [`3e98340`](https://github.com/softistx/nxgt-mail/commit/3e983403270e4e07e472efb0df41eb68ee54caa7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Move to `@nxgt/i18n-vue` `^0.4.0`; no change to this package's behaviour or API.

## 1.0.1

### Patch Changes

- [#90](https://github.com/softistx/nxgt-mail/pull/90) [`f608216`](https://github.com/softistx/nxgt-mail/commit/f6082163f39e385149b013b69a3283cc1688bd37) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The Node floor is now checked in CI, and corrected where it was wrong. `@nxgt/mail`, `-smtp` and `-resend` run on Node `>=20`: CI imports every JavaScript subpath of the packed package under Node 20. `@nxgt/mail-config`, `-i18n`, `-ui` and `-presets` run inside `maizzle build`, which needs Node `^22.22.3`, `^24.15.0` or `>=26` (Maizzle 6's own dependencies require it), not `>=20` as 1.0.0's READMEs said; CI builds the starter at Node 22.22.3.
- Updated dependencies [[`f608216`](https://github.com/softistx/nxgt-mail/commit/f6082163f39e385149b013b69a3283cc1688bd37)]:
  - @nxgt/mail-config@1.0.1

## 1.0.0

### Major Changes

- [#88](https://github.com/softistx/nxgt-mail/pull/88) [`cdf3e69`](https://github.com/softistx/nxgt-mail/commit/cdf3e6966a51a1154a35034c6db488ec6a3b97cc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - 1.0.0: the surface is stable. From here, a breaking change waits for the next major; the policies are in `docs/plan-1.0.md`.
  
  Every internal peer moves to `^1.0.0` in this release, so upgrade the `@nxgt/mail*` packages together.
  
  The one breaking change: `@nxgt/mail` drops the three aliases deprecated in 0.9, as their doc comments announced. Rename them when you upgrade:
  
  - `withTelemetry` → `withMailTelemetry`
  - `withRendererTelemetry` → `withMailRendererTelemetry`
  - `RetryOptions` → `MailRetryOptions`
  
  The other six packages change no API. A prebuilt format-1 build still reads with any `@nxgt/mail` (`MANIFEST_FORMAT` stays 1), so a package that ships one can peer `@nxgt/mail` `>=0.1.0 <2`.

### Patch Changes

- Updated dependencies [[`cdf3e69`](https://github.com/softistx/nxgt-mail/commit/cdf3e6966a51a1154a35034c6db488ec6a3b97cc)]:
  - @nxgt/mail-config@1.0.0

## 0.6.1

### Patch Changes

- [#83](https://github.com/softistx/nxgt-mail/pull/83) [`0db7590`](https://github.com/softistx/nxgt-mail/commit/0db75908ebb7063d5620a1beabbb4d9c47c79739) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Name the supported Node floor, `>=20`, next to each package's peers.
- Updated dependencies [[`0db7590`](https://github.com/softistx/nxgt-mail/commit/0db75908ebb7063d5620a1beabbb4d9c47c79739)]:
  - @nxgt/mail-config@0.2.2

## 0.6.0

### Minor Changes

- [#72](https://github.com/softistx/nxgt-mail/pull/72) [`18cc72e`](https://github.com/softistx/nxgt-mail/commit/18cc72e0a398ae57afaa71531d37077fc5a1e7a6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Catalogues can now be split into folders: under `dir` (default `locales`), a file at `<dir>/<locale>/**/*.json` is read beside `<dir>/<locale>.json`, and its path is a key prefix — `locales/en/mails.json` is `mails.*`, `locales/en/auth/sign-in.json` is `auth.sign-in.*`. A folder name or a file's basename must be `camelCase` or `kebab-case`, like any key segment; every locale needs the same files at the same paths as the fallback locale; and a key two files both claim — flat and folder, or two folder files — fails the build, naming both.
  
  `messages` is a new option, instead of `dir`: a module path whose default export is the resources object (`{ en: {...}, fr: {...} }`), or a function that answers one. Reading it is asynchronous, so `i18n({ messages })` answers a `Promise<MailPlugin>` — `await` it with a plain top-level `await` in `maizzle.config.ts`. Without `messages`, `i18n()` still answers the plugin directly.
  
  Both are read with `@nxgt/i18n-vue`'s own shared loader (`@nxgt/i18n-vue/node`), now a `^0.2.0` dependency; this package's own `checkCatalogues` — deliberately more lenient than `@nxgt/i18n-vue`'s (it does not refuse two conventions of the same key colliding) — still runs on the merged result, unchanged.

## 0.5.0

### Minor Changes

- [#65](https://github.com/softistx/nxgt-mail/pull/65) [`a82da58`](https://github.com/softistx/nxgt-mail/commit/a82da58284b6a525c238081b84de907d8acd849e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Every template gets `dir`, beside `locale`: `'ltr'` or `'rtl'`, derived from
  the locale being built. `localeDirection(locale)` asks the runtime's own
  `Intl.Locale` first — Bun's `getTextInfo()`, Node 22's `textInfo` — and only
  falls back to a small built-in list of right-to-left scripts (Arabic,
  Hebrew, Persian, Urdu, Pashto, Sindhi, Uyghur, Yiddish, Divehi, Sorani
  Kurdish, Syriac, Aramaic, Khowar, Kashmiri, Ajami Hausa) when the runtime
  cannot answer, so a runtime with accurate data always wins. `localeDirection`
  is exported for use outside a template.
  
  `@nxgt/mail-ui`'s `NxLayout` writes it on `<html>`, the body and the wrapper
  table, and its components mirror their physical CSS for it — an alert's
  accent bar, a delta's and a see-also's arrow, a timeline's side. See
  `@nxgt/mail-ui`'s `docs/guide/right-to-left.md`.

### Patch Changes

- [#59](https://github.com/softistx/nxgt-mail/pull/59) [`469d92f`](https://github.com/softistx/nxgt-mail/commit/469d92f0bafbac3a042dd6c28ea5c310e0df62e4) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/mail-i18n` now uses `@nxgt/i18n-vue/core` (a new, regular dependency —
  its functions hold no module-level state, so nothing calls for a peer)
  instead of its own copies of the catalogue and message types,
  `layerCatalogues` and `createFormatter`. Public behaviour is unchanged: every
  existing test, `@ts-expect-error` refusal and `@vue-expect-error` template
  refusal passes without editing.
  
  `TemplateKey` and `TemplateArgs` are now `@nxgt/i18n-vue/core`'s generic
  `KeyOf`/`ArgsOf`, parametrised over this package's own `TemplateMessages`
  instead of `@nxgt/i18n-vue`'s `I18nMessages` — the same generic logic this
  package had copied and specialised by hand.
  
  **`checkCatalogues` stays this package's own copy, deliberately.**
  `@nxgt/i18n-vue`'s version has grown a check this package does not want yet:
  it now refuses two conventions of the same key in one catalogue
  (`sign-in` and `signIn` both present), which would turn the fallback
  locale's silent acceptance of an old-camelCase override — see
  `docs/troubleshooting.md` — into an immediate build failure, in the very
  release that documents the silent case. Its message for a key that is
  neither camelCase nor kebab-case also gained a second example
  (`verifyEmail.title or verify-email.title`). Revisit once `@nxgt/mail-i18n`'s
  catalogues no longer need to carry both conventions.
  
  **`createTranslator` and its `Translate` type stay this package's own too**,
  for two more reasons `@nxgt/i18n-vue/core`'s versions do not hold:
  `Translate<K = MessageKey>` defaults its key type from `@nxgt/i18n-vue`'s own
  augmentable `I18nMessages` — re-exporting it unparametrised would have this
  package's `t()` pick up whatever keys an unrelated app registered with
  `@nxgt/i18n-vue` in the same TypeScript program, since declaration merging is
  global to the program, not to a file. Its `lookup` also matches a key across
  both conventions at the call site (`t('linkExpires')` now finds a catalogue's
  `link-expires`), the same leniency just rejected for `checkCatalogues`, and
  for the same reason: it would revive an old-key override at send time,
  outside the template build's own exact-match check. `createFormatter` has
  neither problem — no generic key type, no lookup — so it is the one function
  this package now takes from `@nxgt/i18n-vue/core` as is. (Found in review;
  fixed before merge.)
  
  **`readCatalogues` and `templateTypes`/`typesSource` stay too**, for a
  different reason: `@nxgt/i18n-vue`'s equivalents (`readCatalogues`,
  `typesSource`) live under `./node`, which is not in its `package.json`
  `exports` — not public API, so not importable here. `@nxgt/mail`'s
  `pickLocale`/`parseAcceptLanguage` were never imported by this package (only
  named in a docstring), so there was nothing to move for them.
  
  Also corrects `docs/troubleshooting.md`: an override under an old
  `camelCase` key is silently accepted only in the fallback locale's own file.
  The same override in another locale's file fails the build immediately,
  naming the locale and the key:
  
  ```
  i18n: fr: presets.linkExpires is not a key of en, the fallback locale
  ```
  
  The same correction lands in `@nxgt/mail-ui`'s and `@nxgt/mail-presets`'
  `docs/troubleshooting.md`, in a changeset of its own.

## 0.4.0

### Minor Changes

- [#55](https://github.com/softistx/nxgt-mail/pull/55) [`56b749b`](https://github.com/softistx/nxgt-mail/commit/56b749b42b20cfdff6930ce0c6a3619d401332c9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Every segment of a catalogue key may now be `kebab-case` as well as
  `camelCase` — `verify-email.link-expires` beside `verifyEmail.linkExpires` —
  checked by `checkCatalogues` with the same rule either way (no underscore,
  no capital first letter, one word per nesting level, never dotted).
  `TemplateMessages` and `MailEmails` type whichever a catalogue uses, so
  `t('presets.link-expires')` and `t('verifyEmail.linkExpires')` both compile
  when the key exists.
  
  **Breaking**, for a template whose file name has a `-`: `emailKey`, which
  finds an e-mail's subject key from its file path, no longer turns `-` into
  a capital. `emailKey('verify-email')` was `'verifyEmail'`; it is now
  `'verify-email'`, the same kebab-case as the file — `emailKey('auth/reset-password-2')` was `'auth.resetPassword2'`, now `'auth.reset-password-2'`. A
  catalogue that wrote the old camelCase form for such a name moves its
  top-level key to match the file; a single-word template (`welcome`,
  `invitation`) is unaffected, since it has no `-` to keep.
  
  **The manifest is not affected.** `emailKey` only finds a message to
  translate at build time; the manifest's `emails` keys stay the template's
  own path (`verify-email`, `auth/reset-password`), its `variables` stay
  placeholder names, and its `subject` values are the translated text — none
  of which is a catalogue key. `formatVersion`/`MANIFEST_FORMAT` stays 1, and
  the fixture manifest this package's build is checked against
  (`test/fixture/mail-manifest.golden.json`) is unchanged, byte for byte, by
  this release: a manifest built after upgrading still reads with `@nxgt/mail`
  0.1.0's renderer.

## 0.3.1

### Patch Changes

- [#47](https://github.com/softistx/nxgt-mail/pull/47) [`67c8852`](https://github.com/softistx/nxgt-mail/commit/67c8852440ffe86761c64b9307a6eeae8a31ee80) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The docs say that, with `@nxgt/mail-ui`'s `ui()` in the plugins, a tag that resolves to no component fails the build, naming the tag and the file.
- Updated dependencies [[`67c8852`](https://github.com/softistx/nxgt-mail/commit/67c8852440ffe86761c64b9307a6eeae8a31ee80), [`aa4f748`](https://github.com/softistx/nxgt-mail/commit/aa4f7480142d8cae4023048f77fdade17aa700f0)]:
  - @nxgt/mail-config@0.2.1

## 0.3.0

### Minor Changes

- [#40](https://github.com/softistx/nxgt-mail/pull/40) [`4d6e59b`](https://github.com/softistx/nxgt-mail/commit/4d6e59bc9af0ad2aef5ea070e579c8638e0ed8ed) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `mail-manifest.json` now starts with `"formatVersion": 1`, and
  `MANIFEST_FORMAT` is exported: the format this version writes. It changes
  only with the manifest's shape, and `@nxgt/mail`'s renderer reads every
  format up to its own within 0.x. A build tool that ships its output can
  assert the format it wrote against the renderer versions it supports.

### Patch Changes

- [#38](https://github.com/softistx/nxgt-mail/pull/38) [`8af7126`](https://github.com/softistx/nxgt-mail/commit/8af7126087c1bd9a1f2087e065512dc85547f35a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-config` peer moves to `^0.2.0`: upgrade `@nxgt/mail-config` with it.
- Updated dependencies [[`8af7126`](https://github.com/softistx/nxgt-mail/commit/8af7126087c1bd9a1f2087e065512dc85547f35a)]:
  - @nxgt/mail-config@0.2.0

## 0.2.0

### Minor Changes

- [#36](https://github.com/softistx/nxgt-mail/pull/36) [`e9ed33d`](https://github.com/softistx/nxgt-mail/commit/e9ed33d3d813a6bcafb7c7e166839efc7113866b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The wrappers move from `.maizzle/i18n/` to `.maizzle/emails/`, and
  `WRAPPERS_DIR` is now `'.maizzle/emails'`: `maizzle serve` lists the e-mails
  under `.maizzle/emails/en` and `.maizzle/emails/fr`, which says what they are.
  The build output is unchanged — `dist/en/verify-email.html` and the manifest
  stay where they were. After upgrading, delete the old `.maizzle/i18n/` folder:
  nothing reads it any more.

### Patch Changes

- [#33](https://github.com/softistx/nxgt-mail/pull/33) [`7cac016`](https://github.com/softistx/nxgt-mail/commit/7cac016adddc10e7c4f5ff73c304838168239149) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `generated/mail.ts` is output of the build, as `dist/` is: git-ignore it and build before type-checking (`"typecheck": "maizzle build && tsc --noEmit"`), rather than commit it. Its header now says so (`// Never edited, never committed: git-ignore it, and build before type-checking.`), and the troubleshooting page covers `Cannot find module './generated/mail'` in a fresh clone.

## 0.1.0

### Minor Changes

- [#24](https://github.com/softistx/nxgt-mail/pull/24) [`f4602d0`](https://github.com/softistx/nxgt-mail/commit/f4602d021a521fffe8ee779ba1eea4bcc750c1af) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The first release: i18n for a Maizzle 6 project — one template per e-mail, ICU catalogues, one output per locale from a single `maizzle build`.
  
  - `i18n({ locales, fallbackLocale })`, a plugin for `@nxgt/mail-config`'s `defineMailConfig`: `locales/<locale>.json` catalogues, and `dist/<locale>/<template>.html` (or `dist/<template>.<locale>.html` with `layout: 'flat'`). `maizzle serve` lists every locale.
  - `t`, `locale` and `placeholder` in templates: `t('verifyEmail.title')` translates in the template's locale; `placeholder('name')` writes `{{ name }}` for a value only known at send time.
  - The build fails, naming the locale and the key, on a catalogue that is missing or does not parse, a key that is not camelCase or missing in one locale, an argument invented, typed differently, missing or unused.
  - `dist/mail-manifest.json`: per e-mail, its variables, the ones that start a URL, its subject per locale and its files — what `@nxgt/mail/renderer` reads at send time. After each build, `generated/mail.ts` types that renderer (`MailEmails`).
  - Catalogues and templates from a package — `i18n({ catalogues, templates })` — merged under your project's, which override them by key and by name.
  - `.maizzle/nxgt-mail-i18n.d.ts`, written from the catalogues, types `t` in the editor and under `vue-tsc`. `createTranslator(catalogues, getLanguage)` formats a message outside templates.

### Patch Changes

- Updated dependencies [[`36ff768`](https://github.com/softistx/nxgt-mail/commit/36ff768079199c800b4491232d48e47b2936845f)]:
  - @nxgt/mail-config@0.1.0
