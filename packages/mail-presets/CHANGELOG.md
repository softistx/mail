# @nxgt/mail-presets

## 1.8.6

### Patch Changes

- [#234](https://github.com/softistx/mail/pull/234) [`3b22070`](https://github.com/softistx/mail/commit/3b220709dc4af06803e6dc1462ffd908be320e2c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The types resolve under `moduleResolution: "nodenext"` as well as `"bundler"`: `@softistx/i18n-vue` moves to `^0.5.5`, whose declarations carry their extensions. The API does not change.
- Updated dependencies [[`3b22070`](https://github.com/softistx/mail/commit/3b220709dc4af06803e6dc1462ffd908be320e2c)]:
  - @softistx/mail-i18n@1.3.7
  - @softistx/mail-ui@1.5.4

## 1.8.5

### Patch Changes

- [#232](https://github.com/softistx/mail/pull/232) [`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Declaration files are now written by Bun, and declaration maps (`.d.ts.map`) no longer ship; the API does not change. Their relative imports carry a `.js` extension. `moduleResolution: "nodenext"` still fails on the `@softistx/i18n-vue` dependency (0.5.4), so keep `"bundler"` for these two packages.

- [#231](https://github.com/softistx/mail/pull/231) [`1310a35`](https://github.com/softistx/mail/commit/1310a3560137307044ddb0a536af387e34044e58) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The built HTML in `samples/` is regenerated with `@maizzle/framework` 6.4.6: border declarations come in another order and an alert's accent bar is one `border-width` shorthand. The mails look the same.
- Updated dependencies [[`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63), [`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63), [`d9b74ae`](https://github.com/softistx/mail/commit/d9b74aec0bbd7075f12534e2c807a61ee52811f6), [`1310a35`](https://github.com/softistx/mail/commit/1310a3560137307044ddb0a536af387e34044e58), [`d9b74ae`](https://github.com/softistx/mail/commit/d9b74aec0bbd7075f12534e2c807a61ee52811f6), [`d9b74ae`](https://github.com/softistx/mail/commit/d9b74aec0bbd7075f12534e2c807a61ee52811f6)]:
  - @softistx/mail-i18n@1.3.6
  - @softistx/mail@1.8.3
  - @softistx/mail-ui@1.5.4

## 1.8.4

### Patch Changes

- [#210](https://github.com/softistx/mail/pull/210) [`ceffebc`](https://github.com/softistx/mail/commit/ceffebc048d7fb2afd36ceba36ef8960bd3c5df8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Build and test against `@maizzle/framework` 6.4.2: the samples are rebuilt (one extra space before the first table and `mso-padding-alt: 0` in place of `calc(0)`; the text parts are identical).
- Updated dependencies [[`ceffebc`](https://github.com/softistx/mail/commit/ceffebc048d7fb2afd36ceba36ef8960bd3c5df8)]:
  - @softistx/mail-ui@1.5.3
  - @softistx/mail-i18n@1.3.4

## 1.8.3

### Patch Changes

- [#205](https://github.com/softistx/mail/pull/205) [`90e0d40`](https://github.com/softistx/mail/commit/90e0d407454c058db3179bb98def68e642c74c91) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Rebuild the shipped samples on Maizzle 6.3.1, which zeroes the MSO padding of buttons.
- Updated dependencies [[`90e0d40`](https://github.com/softistx/mail/commit/90e0d407454c058db3179bb98def68e642c74c91)]:
  - @softistx/mail-i18n@1.3.4
  - @softistx/mail-ui@1.5.2

## 1.8.2

### Patch Changes

- [`f0f8158`](https://github.com/softistx/mail/commit/f0f815887846a231d609d7d24ef28a096344e09e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Published with public access on npmjs. mail-i18n, mail-presets and mail-ui still pull the private `@softistx/i18n-vue` until it goes public.
- Updated dependencies [[`f0f8158`](https://github.com/softistx/mail/commit/f0f815887846a231d609d7d24ef28a096344e09e)]:
  - @softistx/mail@1.8.1
  - @softistx/mail-i18n@1.3.3
  - @softistx/mail-ui@1.5.2

## 1.8.1

### Patch Changes

- [#164](https://github.com/softistx/nxgt-mail/pull/164) [`f4bbf70`](https://github.com/softistx/nxgt-mail/commit/f4bbf70e0717b5f1094451fadef251ce4c30c5b5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The packages are now public on npmjs. They install with a plain `bun add`, with no registry to configure and no token to export.
  
  `@softistx/mail-i18n` now depends on `@softistx/i18n-vue` `^0.5.1`, the first version on npmjs (same code as 0.5.0), whose optional peers are intact, so no second `vue` is installed.
- Updated dependencies [[`f4bbf70`](https://github.com/softistx/nxgt-mail/commit/f4bbf70e0717b5f1094451fadef251ce4c30c5b5)]:
  - @softistx/mail@1.6.1
  - @softistx/mail-i18n@1.3.1
  - @softistx/mail-ui@1.5.1

## 1.8.0

### Minor Changes

- [#153](https://github.com/softistx/nxgt-mail/pull/153) [`6978b9f`](https://github.com/softistx/nxgt-mail/commit/6978b9fbf2b3c5c9de6db9e8feb0b8055867bc61) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Every preset takes `preheader` as an optional variable at send time: `render('verify-email', { name, link, preheader: 'Valid for 10 minutes' })` replaces the hidden preheader line and the first paragraph of the text part; left out, the catalogue's `<preset>.preheader` stays the default. `@softistx/mail` becomes a peer, since the first version that reads manifest format 2 (1.5.0) is needed; the placeholders a default holds (`organization`, `invitee`) stay required ([#152](https://github.com/softistx/nxgt-mail/issues/152)).

### Patch Changes

- Updated dependencies [[`6978b9f`](https://github.com/softistx/nxgt-mail/commit/6978b9fbf2b3c5c9de6db9e8feb0b8055867bc61), [`6978b9f`](https://github.com/softistx/nxgt-mail/commit/6978b9fbf2b3c5c9de6db9e8feb0b8055867bc61)]:
  - @softistx/mail-i18n@1.3.0
  - @softistx/mail@1.5.0
  - @softistx/mail-ui@1.5.0

## 1.7.0

### Minor Changes

- [#150](https://github.com/softistx/nxgt-mail/pull/150) [`29d336a`](https://github.com/softistx/nxgt-mail/commit/29d336a294ff944eb0a4b5fc50546ebc943dd0fb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The fallback URL ("If the button does not work…") of the presets is underlined, so a link is told from its caption without colour, in dark mode too ([#149](https://github.com/softistx/nxgt-mail/issues/149)).

### Patch Changes

- Updated dependencies [[`c549c4b`](https://github.com/softistx/nxgt-mail/commit/c549c4b4cfc59ca428cbf3cef78e0287467b55e9)]:
  - @softistx/mail-ui@1.5.0

## 1.6.0

### Minor Changes

- [#147](https://github.com/softistx/nxgt-mail/pull/147) [`5b18826`](https://github.com/softistx/nxgt-mail/commit/5b18826cc34e7a1b3e24144fa7ef518d38674ab1) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Polish the modern mails ([#146](https://github.com/softistx/nxgt-mail/issues/146)): the rendered HTML changes (a cosmetic minor, as `docs/plan-1.0.md` counts it). The expiry line is a muted caption right under the action, the sign-up-attempted button reads "Reset my password" / "Réinitialiser mon mot de passe", and, with the new opt-in `presetLeadIns` catalogues, the one-line security callout opens with a bold lead-in ("Not you?" / "Pas vous ?"). Without `presetLeadIns` the callout keeps the one sentence `presets.not-you`, so no project's catalogue check changes. Needs `@softistx/mail-ui` with `NxAlert`'s `lead` (the peer range follows its release).

### Patch Changes

- Updated dependencies [[`5b18826`](https://github.com/softistx/nxgt-mail/commit/5b18826cc34e7a1b3e24144fa7ef518d38674ab1)]:
  - @softistx/mail-ui@1.4.0

## 1.5.2

### Patch Changes

- [#144](https://github.com/softistx/nxgt-mail/pull/144) [`2603a74`](https://github.com/softistx/nxgt-mail/commit/2603a74ca978c8902d409197a61a830570bacda1) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Shorten the `sign-up-attempted.action` label (same key, `en` and `fr`) so it stays on one line at 360px: "Sign in or reset password", "Me connecter ou réinitialiser". The presets pick up `@softistx/mail-ui`'s polished fine print, security callout, full-width buttons below 480px, action badge and header wordmark.
- Updated dependencies [[`2603a74`](https://github.com/softistx/nxgt-mail/commit/2603a74ca978c8902d409197a61a830570bacda1)]:
  - @softistx/mail-ui@1.3.0

## 1.5.1

### Patch Changes

- [#140](https://github.com/softistx/nxgt-mail/pull/140) [`18fc9c8`](https://github.com/softistx/nxgt-mail/commit/18fc9c8331ef1f66d48246587ba028407bc80cbf) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Keep the label of a detail row whole at 360px. `NxSummaryData` set no `white-space` or `word-break` on its label cell, so `word-break: break-word` from `<body>` let a long value squeeze "Appareil" into "Apparei" / "l"; the label cell is now `nowrap` with `word-break: normal` (honoured by classic Outlook), and the value wraps instead. The `new-sign-in` and `sign-up-attempted` samples are rebuilt.
- Updated dependencies [[`31a83a8`](https://github.com/softistx/nxgt-mail/commit/31a83a8e91752de166d8d7ffca7c5bd4cecc63fa), [`18fc9c8`](https://github.com/softistx/nxgt-mail/commit/18fc9c8331ef1f66d48246587ba028407bc80cbf)]:
  - @softistx/mail-ui@1.2.1

## 1.5.0

### Minor Changes

- [#133](https://github.com/softistx/nxgt-mail/pull/133) [`fffd345`](https://github.com/softistx/nxgt-mail/commit/fffd345f01907b3ba7c99631372e4d4593cced33) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@softistx/mail-ui`: `NxSummaryData`'s row lines are the neutral `border` colour, which flips in dark mode, instead of a tint of the primary colour, and `NxAlert` takes a `security` variant (the amber of the security kind badge, with a dark twin).
  
  The presets adopt the modern look. Each sets its `kind` on `NxLayout` (security, success or action). The footer's reason is a `<name>.reason` message in the new `presetReasons` export (`en` and `fr`), opt in: list it beside `mails.catalogues`, and a preset reads it behind `has`, so a project that does not keeps the shared `common.footer.why` and a project with its own `de.json` keeps building (a new key in `presetCatalogues` would ask every other locale for it). The copy is tighter: titles of six words or fewer and a body of one or two short sentences, with no key renamed or removed, and the "if this was not you" calls to act kept. Security notices use an amber alert.

### Patch Changes

- [#132](https://github.com/softistx/nxgt-mail/pull/132) [`403d22a`](https://github.com/softistx/nxgt-mail/commit/403d22ae9b6c98a58df29279f71891683bfcb456) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Header and footer. The header shows the logo at 32px (`brand.logo.height`, 1 to 32) only when `width` or `height` is given (the default, with neither, is a logo 120px wide) or, without a logo, the brand's name as an 18px wordmark; `brand.logo.src` may now be one `{{ placeholder }}`. The footer holds the reason (`NxLayout`'s `reason`), "Sent by {brand}" (`sentBy`, on by default when the catalogues have the key) and, with the new `brand.supportUrl`, a "Need help? Contact us" link with its plain-text line. New `NxOptional` wraps a slot in `<!--nx:if x-->…<!--nx:end x-->` (or `nx:unless`) for a value only known at send time; `ui()` keeps those comments through the purge step (also with a project's own `css.purge` object), the manifest counts no variable for them, and the consumer resolves them by the marker contract in the plugin guide (grammar, nesting, the manifest, and a `.txt` slot of one line that carries the placeholder). New export `uiFooterCatalogues`, with the messages `common.footer.sent-by`, `common.footer.help` and `common.footer.help-text` in `en` and `fr`. They are opt-in and not in `uiCatalogues`, so a project with its own `de.json` and `uiCatalogues` keeps building (a new key in a fallback catalogue would ask every other locale for it); list `uiFooterCatalogues` beside `uiCatalogues` to get the lines. The footer reads each key behind `has`: a project without them gets no "Sent by" line and no help link. With neither `brand.logo.width` nor `height` the logo is still 120px wide, as before; give `height` (default 32) and `width` together for classic Outlook. `NxAlert`'s security bars have a dark twin, and a primary colour's dark outlined line follows `color-primary-dark`. `@softistx/mail-ui` adds no peer: the footer asks `has` of `@softistx/mail-i18n` only when it is listed. `@softistx/mail-presets` rebuilds its samples.

- [#131](https://github.com/softistx/nxgt-mail/pull/131) [`f329e77`](https://github.com/softistx/nxgt-mail/commit/f329e7737b8843df4ad2370955ee05bc7b822c1c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Modern look, as `@softistx/material` draws it. `NxButton` takes material's four sizes (24, 32, 36 and 40px high, their weights and a radius of half the height), its tonal, outlined and link labels are `color-primary-text` (and, for the tones, the new `color-info-text`, `color-success-text`, `color-warning-text` and `color-error-text`, after material's `toneText` but darkened to 4.5:1 or better on a 15% tint; outlined and link labels have a dark twin, a tonal one keeps its dark label since its tint does not flip), a filled one darkens on hover (`color-primary-hover`), and the link variant is underlined on hover only. An outlined button is as high as a filled one (1px less vertical padding, MSO included) and draws its line at 90% of the colour (new `color-<colour>-90` tokens, 3:1 or better on the card, `color-primary-90-dark` follows `color-primary-dark`), as material's inset line; a chip keeps 50%. `NxLink` has no underline at rest, a tinted hover and an `underline` prop to opt back in; `color-info` is now `#005bb4` (6.66:1 on the card) and `color-info-dark` defaults to `#54a2ff`. `NxCode` is 32px on a 40px line, the card has material's radius, border and shadow, and the body text is 16px. New `NxKindBadge` and `NxLayout`'s `kind` (`security`, `success`, `action`) put a round badge at the top of the card, with `color-kind-*` tokens and dark twins. `NxIconButton` stays round. `@softistx/mail-presets` rebuilds its samples with the new look.
- Updated dependencies [[`03a5c76`](https://github.com/softistx/nxgt-mail/commit/03a5c76c11c337cd7344600b3b0b0fd2bbca9037), [`403d22a`](https://github.com/softistx/nxgt-mail/commit/403d22ae9b6c98a58df29279f71891683bfcb456), [`f329e77`](https://github.com/softistx/nxgt-mail/commit/f329e7737b8843df4ad2370955ee05bc7b822c1c), [`fffd345`](https://github.com/softistx/nxgt-mail/commit/fffd345f01907b3ba7c99631372e4d4593cced33)]:
  - @softistx/mail-i18n@1.2.0
  - @softistx/mail-ui@1.2.0

## 1.4.0

### Minor Changes

- [#120](https://github.com/softistx/nxgt-mail/pull/120) [`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/mail-presets` (npm) to `@softistx/mail-presets` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/mail-presets` with `@softistx/mail-presets` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`. `@nxgt/mail-presets` gets no new version.

### Patch Changes

- Updated dependencies [[`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5), [`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5)]:
  - @softistx/mail-i18n@1.1.0
  - @softistx/mail-ui@1.1.0

## 1.3.0

### Minor Changes

- [#109](https://github.com/softistx/nxgt-mail/pull/109) [`f915bc1`](https://github.com/softistx/nxgt-mail/commit/f915bc14210e2966ee3a6ada75f7b527b9a8dccb) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add the `sign-up-attempted` preset: the e-mail for the owner of an address someone tried to sign up with while it already has an account. Placeholders `name`, `device`, `time` and `link`; `en` and `fr`.

## 1.2.0

### Minor Changes

- [#100](https://github.com/softistx/nxgt-mail/pull/100) [`c22aada`](https://github.com/softistx/nxgt-mail/commit/c22aada7aa352f8344d9d1cddb114f252cbb1b58) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A sixteenth preset, `confirm-new-email`: a link e-mailed to the new address when a user changes the e-mail of their account, which moves only once the link is clicked, written with `@nxgt/mail-ui` components in `en` and `fr`. It takes `name`, `link` and `expiresIn`, as `verify-email`, and says that nothing changes if it was not the recipient. `PRESETS` now lists sixteen names; `only` accepts any of them.

## 1.1.1

### Patch Changes

- [#94](https://github.com/softistx/nxgt-mail/pull/94) [`cb9db0d`](https://github.com/softistx/nxgt-mail/commit/cb9db0d7a792410fe164d797d151e7a89cd7ecea) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Keep a table row on one line in the text part of a minified build: with `productionConfig`, `Device {{ device }}` no longer splits over two lines with a blank line between rows.
- Updated dependencies []:
  - @nxgt/mail-i18n@1.0.1
  - @nxgt/mail-ui@1.0.1

## 1.1.0

### Minor Changes

- [#92](https://github.com/softistx/nxgt-mail/pull/92) [`9e65306`](https://github.com/softistx/nxgt-mail/commit/9e65306a95d66da3e757976f77563d25e57428d2) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A fifteenth preset, `confirm-action`: a one-time code e-mailed to confirm a sensitive action (step-up re-authentication: changing the e-mail address, turning off two-factor, deleting the account), written with `@nxgt/mail-ui` components in `en` and `fr`. It takes `name`, `code`, `expiresIn` (text, as `sign-in-code`) and `link` (a URL, to secure the account). It does not name the action: the renderer refuses a missing variable, so there is no optional placeholder to carry it. `PRESETS` now lists fifteen names; `only` accepts any of them.

## 1.0.1

### Patch Changes

- [#90](https://github.com/softistx/nxgt-mail/pull/90) [`f608216`](https://github.com/softistx/nxgt-mail/commit/f6082163f39e385149b013b69a3283cc1688bd37) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The Node floor is now checked in CI, and corrected where it was wrong. `@nxgt/mail`, `-smtp` and `-resend` run on Node `>=20`: CI imports every JavaScript subpath of the packed package under Node 20. `@nxgt/mail-config`, `-i18n`, `-ui` and `-presets` run inside `maizzle build`, which needs Node `^22.22.3`, `^24.15.0` or `>=26` (Maizzle 6's own dependencies require it), not `>=20` as 1.0.0's READMEs said; CI builds the starter at Node 22.22.3.
- Updated dependencies [[`f608216`](https://github.com/softistx/nxgt-mail/commit/f6082163f39e385149b013b69a3283cc1688bd37)]:
  - @nxgt/mail-i18n@1.0.1
  - @nxgt/mail-ui@1.0.1

## 1.0.0

### Major Changes

- [#88](https://github.com/softistx/nxgt-mail/pull/88) [`cdf3e69`](https://github.com/softistx/nxgt-mail/commit/cdf3e6966a51a1154a35034c6db488ec6a3b97cc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - 1.0.0: the surface is stable. From here, a breaking change waits for the next major; the policies are in `docs/plan-1.0.md`.
  
  Every internal peer moves to `^1.0.0` in this release, so upgrade the `@nxgt/mail*` packages together.
  
  The one breaking change: `@nxgt/mail` drops the three aliases deprecated in 0.9, as their doc comments announced. Rename them when you upgrade:
  
  - `withTelemetry` → `withMailTelemetry`
  - `withRendererTelemetry` → `withMailRendererTelemetry`
  - `RetryOptions` → `MailRetryOptions`
  
  The other six packages change no API. A prebuilt format-1 build still reads with any `@nxgt/mail` (`MANIFEST_FORMAT` stays 1), so a package that ships one can peer `@nxgt/mail` `>=0.1.0 <2`.

### Minor Changes

- [#86](https://github.com/softistx/nxgt-mail/pull/86) [`662cf54`](https://github.com/softistx/nxgt-mail/commit/662cf54a47aaf6498e4aa4fd85ddf672979ce654) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A fourteenth preset, `recovery-code-used`: a security notice for a spent second-factor recovery code, written with `@nxgt/mail-ui` components in `en` and `fr`. It takes `name`, `when` (the time the code was used, text the sender writes, as `new-sign-in.time`), `recoveryCodesLeft` (also text the sender writes — the build cannot pick an ICU plural branch for a count it only learns at send time, so `recovery-code-used.codes-left` carries the plural for your code to format with `createTranslator` and the real count) and `link` (a URL, to regenerate codes or secure the account). `PRESETS` now lists fourteen names; `only` accepts any of them.

### Patch Changes

- Updated dependencies [[`d7b1ea6`](https://github.com/softistx/nxgt-mail/commit/d7b1ea689609960a61c46c16560f94a303ac5c1e), [`cdf3e69`](https://github.com/softistx/nxgt-mail/commit/cdf3e6966a51a1154a35034c6db488ec6a3b97cc)]:
  - @nxgt/mail-ui@1.0.0
  - @nxgt/mail-i18n@1.0.0

## 0.4.4

### Patch Changes

- [#83](https://github.com/softistx/nxgt-mail/pull/83) [`0db7590`](https://github.com/softistx/nxgt-mail/commit/0db75908ebb7063d5620a1beabbb4d9c47c79739) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Name the supported Node floor, `>=20`, next to each package's peers.
- Updated dependencies [[`0db7590`](https://github.com/softistx/nxgt-mail/commit/0db75908ebb7063d5620a1beabbb4d9c47c79739)]:
  - @nxgt/mail-i18n@0.6.1
  - @nxgt/mail-ui@0.7.1

## 0.4.3

### Patch Changes

- [#81](https://github.com/softistx/nxgt-mail/pull/81) [`7aadece`](https://github.com/softistx/nxgt-mail/commit/7aadecef28e3bfed0324eb9000e0f4d88c23d14b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-ui` peer moves to `^0.7.0`: upgrade `@nxgt/mail-ui` with it.
- Updated dependencies [[`7aadece`](https://github.com/softistx/nxgt-mail/commit/7aadecef28e3bfed0324eb9000e0f4d88c23d14b), [`7aadece`](https://github.com/softistx/nxgt-mail/commit/7aadecef28e3bfed0324eb9000e0f4d88c23d14b)]:
  - @nxgt/mail-ui@0.7.0

## 0.4.2

### Patch Changes

- [#74](https://github.com/softistx/nxgt-mail/pull/74) [`025e4ea`](https://github.com/softistx/nxgt-mail/commit/025e4eabc8d4d288101882934497ee7246e970ac) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-ui` peer moves to `^0.6.0`: upgrade `@nxgt/mail-ui` with it.
- Updated dependencies [[`025e4ea`](https://github.com/softistx/nxgt-mail/commit/025e4eabc8d4d288101882934497ee7246e970ac), [`025e4ea`](https://github.com/softistx/nxgt-mail/commit/025e4eabc8d4d288101882934497ee7246e970ac)]:
  - @nxgt/mail-ui@0.6.0

## 0.4.1

### Patch Changes

- [#72](https://github.com/softistx/nxgt-mail/pull/72) [`18cc72e`](https://github.com/softistx/nxgt-mail/commit/18cc72e0a398ae57afaa71531d37077fc5a1e7a6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-i18n` peer moves to `^0.6.0`: upgrade `@nxgt/mail-i18n` with it. No change here: `i18n({ catalogues, templates })` is unaffected by folder catalogues or `messages`, which are options this package does not set.

- [#73](https://github.com/softistx/nxgt-mail/pull/73) [`93825ae`](https://github.com/softistx/nxgt-mail/commit/93825ae8b9338d8b0d0b1749eb94275d14ff1ac2) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-ui` peer moves to `^0.5.0`: upgrade `@nxgt/mail-ui` with it.
- Updated dependencies [[`18cc72e`](https://github.com/softistx/nxgt-mail/commit/18cc72e0a398ae57afaa71531d37077fc5a1e7a6), [`93825ae`](https://github.com/softistx/nxgt-mail/commit/93825ae8b9338d8b0d0b1749eb94275d14ff1ac2)]:
  - @nxgt/mail-i18n@0.6.0
  - @nxgt/mail-ui@0.5.0

## 0.4.0

### Minor Changes

- [#64](https://github.com/softistx/nxgt-mail/pull/64) [`50d84ca`](https://github.com/softistx/nxgt-mail/commit/50d84ca65aa63be3a3d47b26e28f1136ac48f2f6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Four more presets, written with `@nxgt/mail-ui` components in `en` and `fr`, beside the existing nine: `two-factor-enabled` and `two-factor-disabled` (security, `name` and `link`), `account-deleted` (accounts, `name`, `link` and a required `expiresIn` for the restoration link — required for the same reason as `invitation.expires`: the server that grants the grace period knows its length, the build does not), and `invitation-accepted` (lifecycle, tells the inviter with `invitee`, `organization` and `link`). `PRESETS` now lists thirteen names; `only` accepts any of them.

### Patch Changes

- [#65](https://github.com/softistx/nxgt-mail/pull/65) [`a82da58`](https://github.com/softistx/nxgt-mail/commit/a82da58284b6a525c238081b84de907d8acd849e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-i18n` peer moves to `^0.5.0`: upgrade `@nxgt/mail-i18n` with it.

- [#62](https://github.com/softistx/nxgt-mail/pull/62) [`05c1795`](https://github.com/softistx/nxgt-mail/commit/05c17958f5daff004cbc9c4f18b0e66e8c41e52b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-ui` peer moves to `^0.4.0`: upgrade `@nxgt/mail-ui` with it.
- Updated dependencies [[`469d92f`](https://github.com/softistx/nxgt-mail/commit/469d92f0bafbac3a042dd6c28ea5c310e0df62e4), [`05c1795`](https://github.com/softistx/nxgt-mail/commit/05c17958f5daff004cbc9c4f18b0e66e8c41e52b), [`a82da58`](https://github.com/softistx/nxgt-mail/commit/a82da58284b6a525c238081b84de907d8acd849e), [`a524cec`](https://github.com/softistx/nxgt-mail/commit/a524cec715d74e973c9df62cd7686c88a99e0ab7), [`a82da58`](https://github.com/softistx/nxgt-mail/commit/a82da58284b6a525c238081b84de907d8acd849e)]:
  - @nxgt/mail-i18n@0.5.0
  - @nxgt/mail-ui@0.4.0

## 0.3.0

### Minor Changes

- [#55](https://github.com/softistx/nxgt-mail/pull/55) [`56b749b`](https://github.com/softistx/nxgt-mail/commit/56b749b42b20cfdff6930ce0c6a3619d401332c9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - **Breaking.** Every preset's message key moves from `camelCase` to
  `kebab-case`, matching our convention and the templates' own file names
  (`@nxgt/mail-i18n` 0.4 still accepts the old `camelCase` form too, so
  nothing throws — but an override under the old key is now silently unread,
  and a template still calling the old key fails the build; see the
  troubleshooting entry for the exact error). The renamed keys, old → new:
  
  - `verifyEmail.*` → `verify-email.*`
  - `resetPassword.*` → `reset-password.*`
  - `passwordChanged.*` → `password-changed.*`
  - `emailChanged.*` → `email-changed.*`
  - `signInCode.*` → `sign-in-code.*`
  - `magicLink.*` → `magic-link.*`
  - `newSignIn.*` → `new-sign-in.*`
  - `presets.codeExpires` → `presets.code-expires`
  - `presets.linkExpires` → `presets.link-expires`
  - `presets.linkFallback` → `presets.link-fallback`
  - `presets.notYou` → `presets.not-you`
  
  `welcome.*` and `invitation.*` are one word and unchanged. Rename the keys
  in any `locales/<locale>.json` override, and in any template you replaced a
  preset with that still calls one by its old name.
  
  The `@nxgt/mail-i18n` peer moves to `^0.4.0` and the `@nxgt/mail-ui` peer to
  `^0.3.0`: upgrade both with it.

### Patch Changes

- Updated dependencies [[`56b749b`](https://github.com/softistx/nxgt-mail/commit/56b749b42b20cfdff6930ce0c6a3619d401332c9), [`56b749b`](https://github.com/softistx/nxgt-mail/commit/56b749b42b20cfdff6930ce0c6a3619d401332c9)]:
  - @nxgt/mail-i18n@0.4.0
  - @nxgt/mail-ui@0.3.0

## 0.2.0

### Minor Changes

- [#44](https://github.com/softistx/nxgt-mail/pull/44) [`948a85f`](https://github.com/softistx/nxgt-mail/commit/948a85fe3ddfc59d8825e539447c5add31da4571) Thanks [@SteveGT96](https://github.com/SteveGT96)! - **Breaking.** `verify-email`, `reset-password`, `magic-link`, `sign-in-code` and `invitation` take a new required variable, `expiresIn`: how long the link or the code stays valid, a duration your code writes already translated (`'1 hour'`, `'1 heure'`). It is shown under the button as `This link expires in {{ expiresIn }}.` / `Ce lien expire dans {{ expiresIn }}.`, under the code as `This code expires in {{ expiresIn }}.` / `Ce code expire dans {{ expiresIn }}.`, and in `invitation` as `This invitation expires in {{ expiresIn }}.` / `Cette invitation expire dans {{ expiresIn }}.`, in the HTML and the text part. The manifest lists it in those e-mails' `variables`, so the generated `MailEmails` requires it: add `expiresIn` to every `render` of these five e-mails, or the call no longer compiles, and throws `render: <email> needs the variable expiresIn` untyped. Two keys join the `presets` group, `presets.linkExpires` and `presets.codeExpires`, and one the `invitation` group, `invitation.expires`: a project that builds a locale other than `en` and `fr` translates them, with the `{expiresIn}` argument.

### Patch Changes

- [#45](https://github.com/softistx/nxgt-mail/pull/45) [`b150a4f`](https://github.com/softistx/nxgt-mail/commit/b150a4f58610f945d7d5a86f6ccfa438bf286d32) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-ui` peer moves to `^0.2.0`: upgrade `@nxgt/mail-ui` with it.

- [#51](https://github.com/softistx/nxgt-mail/pull/51) [`8612394`](https://github.com/softistx/nxgt-mail/commit/8612394187df2a6e0e2bdafc681586ccb3c32c8d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The README and the guides show the preview pictures of the version you install: a release pins their URLs to its own tag, where they pointed at 0.1.0 whatever the version.
- Updated dependencies [[`67c8852`](https://github.com/softistx/nxgt-mail/commit/67c8852440ffe86761c64b9307a6eeae8a31ee80), [`a4c91c4`](https://github.com/softistx/nxgt-mail/commit/a4c91c4396e2721a1914057f7c9b3118fcf02cb2), [`2a7b4db`](https://github.com/softistx/nxgt-mail/commit/2a7b4db2e8d26d6f6484bcef715591e1dba44fca), [`b150a4f`](https://github.com/softistx/nxgt-mail/commit/b150a4f58610f945d7d5a86f6ccfa438bf286d32), [`8612394`](https://github.com/softistx/nxgt-mail/commit/8612394187df2a6e0e2bdafc681586ccb3c32c8d), [`d1b4a69`](https://github.com/softistx/nxgt-mail/commit/d1b4a69be9c9ce6fb7ecd7d7b5cc383ddb165c49)]:
  - @nxgt/mail-i18n@0.3.1
  - @nxgt/mail-ui@0.2.0

## 0.1.2

### Patch Changes

- [#40](https://github.com/softistx/nxgt-mail/pull/40) [`4d6e59b`](https://github.com/softistx/nxgt-mail/commit/4d6e59bc9af0ad2aef5ea070e579c8638e0ed8ed) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-i18n` peer moves to `^0.3.0`: upgrade `@nxgt/mail-i18n` with it.
- Updated dependencies [[`8af7126`](https://github.com/softistx/nxgt-mail/commit/8af7126087c1bd9a1f2087e065512dc85547f35a), [`4d6e59b`](https://github.com/softistx/nxgt-mail/commit/4d6e59bc9af0ad2aef5ea070e579c8638e0ed8ed), [`8af7126`](https://github.com/softistx/nxgt-mail/commit/8af7126087c1bd9a1f2087e065512dc85547f35a)]:
  - @nxgt/mail-i18n@0.3.0
  - @nxgt/mail-ui@0.1.1

## 0.1.1

### Patch Changes

- [#36](https://github.com/softistx/nxgt-mail/pull/36) [`e9ed33d`](https://github.com/softistx/nxgt-mail/commit/e9ed33d3d813a6bcafb7c7e166839efc7113866b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail-i18n` peer moves to `^0.2.0`: upgrade `@nxgt/mail-i18n` with it.
- Updated dependencies [[`7cac016`](https://github.com/softistx/nxgt-mail/commit/7cac016adddc10e7c4f5ff73c304838168239149), [`e9ed33d`](https://github.com/softistx/nxgt-mail/commit/e9ed33d3d813a6bcafb7c7e166839efc7113866b)]:
  - @nxgt/mail-i18n@0.2.0
  - @nxgt/mail-ui@0.1.0

## 0.1.0

### Minor Changes

- [#24](https://github.com/softistx/nxgt-mail/pull/24) [`50b521d`](https://github.com/softistx/nxgt-mail/commit/50b521ddafdb451049589d8f56fc08eece644124) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The first release: nine ready transactional e-mails, built by your own Maizzle project with your brand.
  
  - `verify-email`, `reset-password`, `password-changed`, `email-changed`, `sign-in-code`, `magic-link`, `new-sign-in`, `welcome` and `invitation`: templates of `@nxgt/mail-ui` components, their messages in `en` and `fr`, the values known only at send time left as placeholders.
  - `presets({ only })` answers `{ templates, catalogues }` for `@nxgt/mail-i18n`'s `i18n({ templates, catalogues })`; a preset that does not exist, or one named twice, is refused. `PRESETS`, `PresetName` and `presetCatalogues` name them.
  - A template of the same name in your `emails/` replaces a preset, and your `locales/<locale>.json` overrides any of its messages key by key.
  - `@nxgt/mail/renderer` sends the presets' build, each value filled and escaped.

### Patch Changes

- Updated dependencies [[`f4602d0`](https://github.com/softistx/nxgt-mail/commit/f4602d021a521fffe8ee779ba1eea4bcc750c1af), [`c1cfb52`](https://github.com/softistx/nxgt-mail/commit/c1cfb5263185ac03d282c15f32e593a8afcb1d3b)]:
  - @nxgt/mail-i18n@0.1.0
  - @nxgt/mail-ui@0.1.0
