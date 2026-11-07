# Troubleshooting `@softistx/mail-ui`

Each entry is headed by the message you see. The last section holds the traps
that fail no build — a build that succeeds and is wrong. Search this page for
the words of your message.

How the messages are shaped:

- **A wiring mistake is a `TypeError` starting `ui:`**, thrown by the `ui()`
  call in `maizzle.config.ts` when the config loads, so `maizzle build` and
  `maizzle serve` stop before any template is built. Fix the call.
- **A build failure is a plain `Error`**, thrown while `maizzle build` renders
  a template, and printed after Vue's own
  `[Vue warn]: Unhandled error during execution of setup function`, or
  `of render function` for a tag that resolves to no component. It names the
  component or the template and what to fix. It has no `code`: it is a
  mistake in the config, not a condition to catch.
- **The build fails under `NODE_ENV=production` too.** Vue prints no warning
  there, but `ui()` sets `app.config.throwUnhandledErrorInProduction`, so the
  error still stops the build.
- **A tag that resolves to no component starts `ui:` too**, though no option
  causes it: it is a build failure, not a wiring one.
- **A message never holds a value you passed**: it names the option or the
  token, never the URL or the colour.

The samples below use the locales `en` and `fr`, the template
`emails/welcome.vue`, and the brand `Acme`.

## Index

**Wiring** — when `maizzle.config.ts` loads
- [`ui: options must be an object, as { brand: { name: 'Acme' } }`](#ui-options-must-be-an-object-as--brand--name-acme--)
- [`ui: brand must be an object, as { name: 'Acme', url: 'https://acme.example' }`](#ui-brand-must-be-an-object-as--name-acme-url-httpsacmeexample-)
- [`ui: brand.name must be the name the e-mails show`](#ui-brandname-must-be-the-name-the-e-mails-show)
- [`ui: brand.url must be an absolute http(s) URL`](#ui-brandurl-must-be-an-absolute-https-url)
- [`ui: brand.logo.src must be an absolute http(s) URL or one {{ placeholder }} — a mail client loads nothing relative`](#ui-brandlogosrc-must-be-an-absolute-https-url-or-one--placeholder---a-mail-client-loads-nothing-relative)
- [`ui: brand.logo.width must be a width in pixels`](#ui-brandlogowidth-must-be-a-width-in-pixels)
- [`ui: brand.logo.height must be a height in pixels from 1 to 32`](#ui-brandlogoheight-must-be-a-height-in-pixels-from-1-to-32)
- [`ui: brand.logo.darkSrc cannot go with a {{ placeholder }} brand.logo.src — an optional logo has one image`](#ui-brandlogodarksrc-cannot-go-with-a--placeholder--brandlogosrc--an-optional-logo-has-one-image)
- [`ui: brand.color must be a colour as #rrggbb, or BRAND_COLOR_AT_SEND`](#ui-brandcolor-must-be-a-colour-as-rrggbb-or-brand_color_at_send)
- [`ui: theme.color-primary cannot be set with brand.color at send time — the colour sets it`](#ui-themecolor-primary-cannot-be-set-with-brandcolor-at-send-time--the-colour-sets-it)
- [`ui: theme.color-card-dark must be #rrggbb with brand.color at send time`](#ui-themecolor-card-dark-must-be-rrggbb-with-brandcolor-at-send-time)
- [`ui: theme grounds leave no colour that reads at AA`](#ui-theme-grounds-leave-no-colour-that-reads-at-aa-on-them-with-brandcolor-at-send-time)
- [`ui: theme.<token> uses a #f10d.. colour`](#ui-themetoken-uses-a-f10d-colour-which-a-brand-colour-reserves-for-its-slots)
- [`ui: brand.supportUrl must be an absolute http(s) URL, a mailto: address or one {{ placeholder }}`](#ui-brandsupporturl-must-be-an-absolute-https-url-a-mailto-address-or-one--placeholder-)
- [`ui: brand.logo.alt must be a string`](#ui-brandlogoalt-must-be-a-string)
- [`ui: brand.logo.darkSrc must be an absolute http(s) URL — a mail client loads nothing relative`](#ui-brandlogodarksrc-must-be-an-absolute-https-url--a-mail-client-loads-nothing-relative)
- [`ui: theme must be an object of tokens, as { 'color-primary': '#0f766e' }`](#ui-theme-must-be-an-object-of-tokens-as--color-primary-0f766e-)
- [`ui: theme.--color-primary is not a token of the theme — name one of theme.css without its --, as color-primary`](#ui-theme--color-primary-is-not-a-token-of-the-theme--name-one-of-themecss-without-its----as-color-primary)
- [`ui: theme.color-primary must be a CSS value, as #0f766e or 8px`](#ui-themecolor-primary-must-be-a-css-value-as-0f766e-or-8px)

**Build** — while `maizzle build` renders
- [`ui: no component resolver of Maizzle was found — is @maizzle/framework 6 installed?`](#ui-no-component-resolver-of-maizzle-was-found--is-maizzleframework-6-installed)
- [`[Vue warn]: Failed to resolve component: NxLayout`](#vue-warn-failed-to-resolve-component-nxlayout)
- [`NxLayout: ui() is not in the plugins of defineMailConfig`](#nxlayout-ui-is-not-in-the-plugins-of-definemailconfig)
- [`ui: <NxButon> in emails/welcome.vue is no component — check its name, or add the plugin or the components folder that brings it`](#ui-nxbuton-in-emailswelcomevue-is-no-component--check-its-name-or-add-the-plugin-or-the-components-folder-that-brings-it)
- [`i18n: en: welcome calls t('common.footer.why'), which is not a key of the catalogues`](#i18n-en-welcome-calls-tcommonfooterwhy-which-is-not-a-key-of-the-catalogues)
- [`i18n: ar: common.footer.sent-by is missing — en, the fallback locale, has it`](#i18n-ar-commonfooter-sent-by-is-missing--en-the-fallback-locale-has-it)
- [`NxProgress: modelValue must be a number known when the e-mail is built — a placeholder is filled only when it is sent`](#nxprogress-modelvalue-must-be-a-number-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxAvatar: size must be a number known when the e-mail is built — a placeholder is filled only when it is sent`](#nxavatar-size-must-be-a-number-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxAvatarGroup: max must be a number known when the e-mail is built — a placeholder is filled only when it is sent`](#nxavatargroup-max-must-be-a-number-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxLayout: width must be a number known when the e-mail is built — a placeholder is filled only when it is sent`](#nxlayout-width-must-be-a-number-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxCountBadge: count must be a number known when the e-mail is built — a placeholder is filled only when it is sent`](#nxcountbadge-count-must-be-a-number-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxIconButton: icon must be known when the e-mail is built — a placeholder is filled only when it is sent`](#nxiconbutton-icon-must-be-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxKindBadge: glyph must be known when the e-mail is built — a placeholder is filled only when it is sent`](#nxkindbadge-glyph-must-be-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxKindBadge: kind must be security, success or action, not danger`](#nxkindbadge-kind-must-be-security-success-or-action-not-danger)
- [`NxOptional: value must be one whole {{ placeholder }} or a literal, not text around a placeholder`](#nxoptional-value-must-be-one-whole--placeholder--or-a-literal-not-text-around-a-placeholder)
- [`NxHighlightText: query must be text known when the e-mail is built — a placeholder is filled only when it is sent`](#nxhighlighttext-query-must-be-text-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxRating: modelValue must be a number known when the e-mail is built — a placeholder is filled only when it is sent`](#nxrating-modelvalue-must-be-a-number-known-when-the-e-mail-is-built--a-placeholder-is-filled-only-when-it-is-sent)
- [`NxEventChip: color must be a colour of the theme, as success, or a hex colour, as #0f766e — the build mixes its tint`](#nxeventchip-color-must-be-a-colour-of-the-theme-as-success-or-a-hex-colour-as-0f766e--the-build-mixes-its-tint)
- [`NxOpeningHours: dayOfWeek must be a whole number from 0 (Sunday) to 6 (Saturday)`](#nxopeninghours-dayofweek-must-be-a-whole-number-from-0-sunday-to-6-saturday)
- [`NxContacts: type must be EMAIL, FAX, MOBILE, PHONE or WEBSITE`](#nxcontacts-type-must-be-email-fax-mobile-phone-or-website)

**Upgrading**
- [`i18n: en: welcome calls t('common.avatarGroup.more'), which is not a key of the catalogues`](#i18n-en-welcome-calls-tcommonavatargroupmore-which-is-not-a-key-of-the-catalogues)

**Traps: a build that succeeds and is wrong**
- [A tint written with an alpha (`bg-primary/15`) is missing in Outlook](#a-tint-written-with-an-alpha-bg-primary15-is-missing-in-outlook)
- [A side border (`border-b`) is gone, and the style ends with `border: 0`](#a-side-border-border-b-is-gone-and-the-style-ends-with-border-0)
- [A project's own component does not replace the package's](#a-projects-own-component-does-not-replace-the-packages)
- [An element placed directly in `NxCard` breaks the card](#an-element-placed-directly-in-nxcard-breaks-the-card)
- [`class="mb-0"` leaves the space under a boxed component (`NxAlert`, `NxCard`, `NxHero`, the metric cards…)](#classmb-0-leaves-the-space-under-a-boxed-component-nxalert-nxcard-nxhero-the-metric-cards)
- [The editor says `Property 'brand' does not exist` in a template](#the-editor-says-property-brand-does-not-exist-in-a-template)
- [Biome reports `parse` errors in a template as soon as you edit it](#biome-reports-parse-errors-in-a-template-as-soon-as-you-edit-it)
- [`NxLink` is unreadable in light mode, or in dark mode](#nxlink-is-unreadable-in-light-mode-or-in-dark-mode)
- [A bug in `@softistx/mail-ui` itself](#a-bug-in-nxgtmail-ui-itself)

---

## Wiring

### `ui: options must be an object, as { brand: { name: 'Acme' } }`

**When:** loading `maizzle.config.ts`, when `ui` is called with nothing, or
with the brand's name alone: `ui()`, `ui('Acme')`.
**Why:** `ui` takes one object of options; `brand` is the one it requires,
because the layout's header and footer show it.
**Fix:**

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { ui } from '@softistx/mail-ui';

export default defineMailConfig({
  plugins: [ui({ brand: { name: 'Acme' } })],   // not ui('Acme')
});
```

### `ui: brand must be an object, as { name: 'Acme', url: 'https://acme.example' }`

**When:** loading `maizzle.config.ts`, when `brand` is missing, or is the
name alone: `ui({})`, `ui({ brand: 'Acme' })`.
**Why:** the brand is a name, and optionally a link and a logo; it is an
object so that the last two can be added.
**Fix:**

```ts
ui({ brand: { name: 'Acme', url: 'https://acme.example' } });
```

### `ui: brand.name must be the name the e-mails show`

**When:** loading `maizzle.config.ts`, when `brand.name` is missing, not a
string, or blank — often an environment variable that is not set:
`{ name: process.env.BRAND_NAME }`.
**Why:** the header shows the name when there is no logo, and the footer
always does; a blank name would leave both empty.
**Fix:**

```ts
ui({ brand: { name: 'Acme' } });
```

### `ui: brand.url must be an absolute http(s) URL`

**When:** loading `maizzle.config.ts`, when `brand.url` is set to a relative
path (`/home`), a bare domain (`acme.example`), another scheme, or a string
with a space in it.
**Why:** the header and the footer link to it, and a mail client has no page
to resolve a relative link against.
**Fix:**

```ts
ui({ brand: { name: 'Acme', url: 'https://acme.example' } });
```

Leave `url` out for a header and a footer without a link.

### `ui: brand.logo.src must be an absolute http(s) URL or one {{ placeholder }} — a mail client loads nothing relative`

**When:** loading `maizzle.config.ts`, when `brand.logo` is set and its `src`
is missing, relative (`/logo.png`, `images/logo.png`), not a string, text
around a placeholder (`https://cdn.example/{{ file }}`) — or when `logo` is
the URL alone: `logo: 'https://…'`.
**Why:** the image is loaded by the mail client, from wherever the e-mail is
read; only an absolute URL points somewhere from there. A value known at send
time is one whole placeholder, which the optional section of the logo wraps.
**Fix:**

```ts
ui({
  brand: {
    name: 'Acme',
    logo: { src: 'https://acme.example/logo.png', width: 96 },   // not logo: '…'
  },
});
```

Host the image where the recipients can reach it; `public/` in the project is
served by `maizzle serve`, not by the mail client.

### `ui: brand.logo.width must be a width in pixels`

**When:** loading `maizzle.config.ts`, when `brand.logo.width` is a string
(`'96px'`, `'100%'`), zero, negative, or not a whole number.
**Why:** it is written as the image's `width` attribute, which a mail client
reads as a whole number of pixels.
**Fix:**

```ts
logo: { src: 'https://acme.example/logo.png', width: 96 }
```

Leave `width` out for the default, `120`.

### `ui: brand.logo.height must be a height in pixels from 1 to 32`

**When:** loading `maizzle.config.ts`, when `brand.logo.height` is `0`, over
`32`, not a whole number, or not a number (`'32'`).
**Why:** the header is 32px tall at most; a taller logo would swell the top of
every e-mail.
**Fix:**

```ts
logo: { src: 'https://acme.example/logo.png', height: 24 }  // 1 to 32, default 32
```

### `ui: brand.logo.darkSrc cannot go with a {{ placeholder }} brand.logo.src — an optional logo has one image`

**When:** loading `maizzle.config.ts`, when `brand.logo.src` is a
placeholder and `darkSrc` is set.
**Why:** an optional logo is one section with one image; the dark twin
would need a second variable and a section of its own.
**Fix:** drop `darkSrc`, or give `src` as a URL:

```ts
logo: { src: 'https://acme.example/logo.png', darkSrc: 'https://acme.example/logo-light.png' }
```

### `ui: brand.supportUrl must be an absolute http(s) URL, a mailto: address or one {{ placeholder }}`

**When:** loading `maizzle.config.ts`, when `brand.supportUrl` is relative
(`/help`), a bare address (`help@acme.example`), another scheme (`tel:…`) or
not a string.
**Why:** the link is opened by the mail client, far from your site.
**Fix:**

```ts
ui({ brand: { name: 'Acme', supportUrl: 'mailto:help@acme.example' } });
```

### `ui: brand.color must be a colour as #rrggbb, or BRAND_COLOR_AT_SEND`

**When:** loading `maizzle.config.ts`, when `brand.color` is a short hex
(`#fff`), a name (`violet`), another colour syntax (`rgb(…)`, `oklch(…)`) or
not a string.
**Why:** the button's text and the links' shades are computed from the colour's
contrast, which needs its six hex digits; the only other value is
`BRAND_COLOR_AT_SEND`.
**Fix:**

```ts
ui({ brand: { name: 'Acme', color: '#6366f1' } });
```

### `ui: theme.color-primary cannot be set with brand.color at send time — the colour sets it`

**When:** loading `maizzle.config.ts`, with `color: BRAND_COLOR_AT_SEND` and a
`theme` that sets `color-primary`.
**Why:** `recolor` fills the primary at send time; a fixed one would not move.
**Fix:** drop the token, or give `brand.color` a literal `#rrggbb`.

### `ui: theme.color-card-dark must be #rrggbb with brand.color at send time`

**When:** `color: BRAND_COLOR_AT_SEND` with `color-background`, `color-card`,
`color-background-dark` or `color-card-dark` set to `oklch(…)` or `var(…)`.
**Why:** the links and the dark button are reached at AA on those grounds,
which `recolor` reads from the marker as `#rrggbb`.
**Fix:**

```ts
ui({
	brand: { name: 'Acme', color: BRAND_COLOR_AT_SEND },
	theme: { 'color-card-dark': '#0f172b' },
});
```

### `ui: theme grounds leave no colour that reads at AA on them with brand.color at send time`

**When:** loading `maizzle.config.ts`, with `color: BRAND_COLOR_AT_SEND` and
mid-tone `color-card`, `color-background`, `color-card-dark` or
`color-background-dark` (`#555555`).
**Why:** a link or a label must reach 4.5:1 on its ground, and no shade of any
colour does on a mid-tone one; `recolor` would fail at the first send.
**Fix:** a light page and card in light, a dark page and card in dark.

### `ui: theme.<token> uses a #f10d.. colour, which a brand colour reserves for its slots`

**When:** loading `maizzle.config.ts`, with any `brand.color` and a `theme`
value such as `#f10d55`.
**Why:** `#f10d10` to `#f10d29` are the colour slots `recolor` fills; the
same colour elsewhere would be rewritten.
**Fix:** change the colour by one digit (`#f20d55`).

### `ui: brand.logo.alt must be a string`

**When:** loading `maizzle.config.ts`, when `brand.logo.alt` is set to
something else than a string, such as `null` or `false`.
**Why:** it is written as the image's `alt`, the text shown while images are
blocked.
**Fix:**

```ts
logo: { src: 'https://acme.example/logo.png', alt: 'Acme' }
```

Leave `alt` out to use the brand's name.

### `ui: brand.logo.darkSrc must be an absolute http(s) URL — a mail client loads nothing relative`

**When:** loading `maizzle.config.ts`, when `brand.logo.darkSrc` is set and
is relative, or not a string.
**Why:** shown instead of `src` under dark mode, it is loaded by the mail
client the same way `src` is; only an absolute URL points somewhere from
there. See [Dark mode](guide/dark-mode.md).
**Fix:**

```ts
logo: {
  src: 'https://acme.example/logo-dark-on-transparent.png',
  darkSrc: 'https://acme.example/logo-light-on-transparent.png', // not '/logo-light.png'
}
```

Leave `darkSrc` out for `src` to show in both modes.

### `ui: theme must be an object of tokens, as { 'color-primary': '#0f766e' }`

**When:** loading `maizzle.config.ts`, when `theme` is a list, a string (the
path to a CSS file), or `null`.
**Why:** `theme` overrides tokens of the package's theme one by one, by
name; it is not a replacement stylesheet.
**Fix:**

```ts
ui({
  brand: { name: 'Acme' },
  theme: { 'color-primary': '#0f766e', 'radius-lg': '4px' },
});
```

Leave `theme` out for the package's theme as it is.

### `ui: theme.--color-primary is not a token of the theme — name one of theme.css without its --, as color-primary`

The message names the token you passed.

**When:** loading `maizzle.config.ts`, for a token written as CSS writes it
(`'--color-primary'`), in camelCase (`colorPrimary`), misspelt
(`color-primery`), or not declared by the theme (`color-brand`).
**Why:** `theme` only overrides the tokens `@softistx/mail-ui/theme.css`
declares, named without their `--`; a token it does not declare would style
nothing, so it is refused rather than ignored.
**Fix:**

```ts
theme: { 'color-primary': '#0f766e' }   // not '--color-primary'
```

The tokens are the `--…` lines of `node_modules/@softistx/mail-ui/theme.css`:
colours (`color-primary`, `color-error`, …) and radii (`radius-sm` to
`radius-xl`). A colour's tints (`color-primary-15`, …) follow it when you
override the colour; a tint can also be overridden alone.

### `ui: theme.color-primary must be a CSS value, as #0f766e or 8px`

The message names the token you passed.

**When:** loading `maizzle.config.ts`, when a token's value is not a string
(`'radius-lg': 4`), is empty, or holds a `;`, a brace, an angle bracket, a
quote, a backslash, a CSS comment or a line break — `'#0f766e; color: red'`,
`"'#0f766e' /* brand */"`.
**Why:** each value is written into one CSS declaration; anything that could
end it or open another is refused.
**Fix:**

```ts
theme: { 'color-primary': '#0f766e', 'radius-lg': '4px' }   // not 4
```

---

## Build

These fail while `maizzle build` renders a template: the build stops, and the
line to read starts `Error:`, after Vue's warning and a stack trace.

### `ui: no component resolver of Maizzle was found — is @maizzle/framework 6 installed?`

This one is a plain `Error`, not a `TypeError`: the call is right, the
install is not.

**When:** `maizzle build`, on the first component or template installed
under `node_modules`, when Maizzle's own component resolver is not among the
Vite plugins — a Maizzle other than 6, or none.
**Why:** `ui()` resolves the tags of files installed from npm, which Maizzle
skips, by asking Maizzle's own resolver, so they resolve as a project's
template would. `@maizzle/framework` 6 is a required peer.
**Fix:** install Maizzle 6 in the project, beside `@softistx/mail-ui`:

```sh
bun add @softistx/mail-ui @maizzle/framework@^6
```

### `[Vue warn]: Failed to resolve component: NxLayout`

One such warning for each tag that did not resolve: `NxTypography`,
`NxButton`, …

**When:** `maizzle build`, when `ui()` is not in the plugins. What follows
depends on the template: `TypeError: Cannot read properties of undefined
(reading 'name')` when it reads `brand.name`; with `@softistx/mail-i18n`,
`i18n: en/welcome.html is empty — a tag of its template resolved to no
component; list the plugin that brings it, as ui()` after the build; without
it, nothing. The build then succeeds, and the built e-mail holds its doctype
and nothing else.
**Why:** Vue renders a component it cannot resolve as nothing. Maizzle
resolves the tags of the project's own templates from its `components`
folders, but skips every file under `node_modules`: the package's components,
and templates installed from npm such as `@softistx/mail-presets`'s. `ui()`
resolves the tags of those files with Maizzle's own resolver: the project's
`components/` and its subfolders, every `components.source` folder, the
`Nx*` components, then Maizzle's built-ins, as in a project's template.
**Fix:** list `ui()`, rather than registering `COMPONENTS_DIR` in
`components.source`:

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { ui } from '@softistx/mail-ui';

export default defineMailConfig({
  plugins: [ui({ brand: { name: 'Acme' } })],
});
```

A template installed from another package, which uses a component that is
neither the project's, nor an `Nx*` component, nor one of Maizzle's, fails
the build once `ui()` is listed:
[`ui: <…> in … is no component`](#ui-nxbuton-in-emailswelcomevue-is-no-component--check-its-name-or-add-the-plugin-or-the-components-folder-that-brings-it).
That package's plugin must resolve it.

### `NxLayout: ui() is not in the plugins of defineMailConfig`

**When:** `maizzle build`, on the first template that uses `<NxLayout>`, when
the project registers the package's components itself — `COMPONENTS_DIR` in
`components.source` — without calling `ui()`.
**Why:** the layout reads the brand and the theme that `ui()` provides.
Registering the folder makes `<NxLayout>` resolve, but provides neither.
**Fix:** register the components through `ui()`, which does both:

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { ui } from '@softistx/mail-ui';

export default defineMailConfig({
  plugins: [ui({ brand: { name: 'Acme' } })],
  // no components.source pointing at COMPONENTS_DIR
});
```

### `ui: <NxButon> in emails/welcome.vue is no component — check its name, or add the plugin or the components folder that brings it`

**When:** `maizzle build`, or a render of `maizzle serve`, when a template or
a component writes a tag that nothing resolves — a typo such as `<NxButon>`
for `<NxButton>` or `<nx-buton>`, or in the `is` of `<component is="…">`,
anywhere in the template, nested in a card or not, in a `v-if` branch or
not. The message names the tag as written and the file it
is written in: the template, a component, or an installed template under
`node_modules`.
**Why:** Vue renders a tag it cannot resolve as an unknown element
(`<nxbuton>`) or as nothing, and warns only in development: the build would
pass and the e-mail go out without the button. `ui()` checks every tag the
compiled template still asks Vue for by name, once every resolver has run —
Maizzle's, and the one for installed files. A component the app registers
(`app.component('Greeting', …)` in a plugin of `vue.plugins`) resolves, and
passes; Maizzle's own (`<Button>`, `<Spacer>`) do too.
**Fix:** correct the tag, or bring the component it names: create
`components/<name>.vue` in the project, list the plugin of the package that
ships it, or add its folder to `components.source`.

```vue
<!-- emails/welcome.vue -->
<NxCard>
  <NxButton :href="placeholder('link')">{{ t('welcome.action') }}</NxButton>
</NxCard>
```

Only a name a component can have is checked: one in PascalCase, or in
kebab-case with a `-`. A lowercase HTML tag Vue does not know (`<center>`,
`<big>`) and a namespaced one (`<o:p>`, `<v:rect>`) are written as they are,
as Maizzle writes them. A kebab-case tag meant to reach the HTML as it is is
not a component either: Maizzle passes `amp-*` through, and
`vue.customElements` in `maizzle.config.ts` names the others.

### `i18n: en: welcome calls t('common.footer.why'), which is not a key of the catalogues`

The message names your locale and template; the key starts `common.`.

**When:** `maizzle build`, on the first template that uses `<NxLayout>` (its
footer calls `t('common.footer.why')`, and, with `sentBy`,
`t('common.footer.sent-by')`), or an `<NxAvatarGroup>` hiding avatars
past its `max` (its `+N` calls `t('common.avatar-group.more')`), an
`<NxTimeline>` with no events and no `empty`
(`t('common.timeline.empty')`), an `<NxGoalCard>`
(`t('common.metrics.of-target')`), an `<NxCompareCard>` whose boxes have no
`label` (`t('common.metrics.this-period')`, `t('common.metrics.last-period')`),
an `<NxSeeAlso>` with links and no `label` (`t('common.see-also')`), an
`<NxCountBadge>` above 0 (`t('common.count-badge.label')`), or that calls
`t('common.greeting')` or another `common.` key, when `@softistx/mail-i18n` is in the plugins without
the package's messages.
**Why:** the `common.*` messages ship in `uiCatalogues`, not in the
project's `locales/`. The i18n plugin only knows them when they are passed
to it.
**Fix:**

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues } from '@softistx/mail-ui';

export default defineMailConfig({
  plugins: [
    ui({ brand: { name: 'Acme' } }),
    i18n({ locales: ['en', 'fr'], catalogues: [uiCatalogues] }),
  ],
});
```

`uiCatalogues` holds `en` and `fr`. A project in another locale — a
right-to-left one (`ar`, `he`, …) included — writes the `common` keys in its
own `locales/<locale>.json`; a key there overrides the package's, key by key.
See [Right-to-left languages](guide/right-to-left.md).

---

### `i18n: ar: common.footer.sent-by is missing — en, the fallback locale, has it`

The message names the locale that lacks the key; the key is one of
`common.footer.sent-by`, `common.footer.help` or `common.footer.help-text`.

**When:** `maizzle build`, in a project that writes the `common.footer.*` keys
itself (its own `locales/<locale>.json`, as an `ar` or `de` project does) and
gave one locale the new footer key but not another, or set `<NxLayout sentBy>`
where the key is missing.
**Why:** `@softistx/mail-i18n` compares every locale with the fallback
locale's keys. Without `sentBy`, the footer shows "Sent by" only where the
key exists; with `sentBy`, it needs `common.footer.sent-by`;
the help keys are read behind `has`, so a project without them just has no help line; one that lists `uiFooterCatalogues` and builds another locale writes the three keys there too.
**Fix:** write the key in the locale named, or take it out of the others:

```json
// locales/ar.json
{ "common": { "footer": { "sent-by": "أرسلها {brand}" } } }
```

---

### `NxProgress: modelValue must be a number known when the e-mail is built — a placeholder is filled only when it is sent`

The prop named is `modelValue`, `max` or `height` (which must also be above 0).

**When:** `maizzle build`, on a template whose `<NxProgress>` is given a
placeholder or any value that is not a number:
`<NxProgress :model-value="placeholder('share')" />`,
`<NxProgress model-value="40" />` (a string, without the `:`). The cards that
draw an `NxProgress` fail the same way: `<NxGoalCard>`'s `value`
(`modelValue`) and `target` (`max`), `<NxRatioCard>`'s `percent` and each
`percent` of `<NxBreakdownCard>`'s `items` (`modelValue`) —
`<NxGoalCard label="Seats" :value="placeholder('used')" :target="10" />`.
**Why:** the bar's width is computed when the e-mail is built; a placeholder
is only filled when it is sent. Rather than draw an empty bar, the build stops.
**Fix:** pass a number with `v-bind`. For a share that differs per recipient,
write it as text, which a placeholder fills — or use an `<NxStatCard>`, which
draws no bar:

```vue
<template>
  <NxProgress :model-value="2" :max="3" />
  <NxTypography>{{ t('onboarding.progress', { done: placeholder('done') }) }}</NxTypography>
</template>
```

### `NxAvatar: size must be a number known when the e-mail is built — a placeholder is filled only when it is sent`

**When:** `maizzle build`, on a template whose `<NxAvatar>` is given a
placeholder or any value that is not a number:
`<NxAvatar :size="placeholder('size')" />`.
**Why:** `size` is written into an inline `style` (`width: …px; height: …px;`)
computed when the e-mail is built. A placeholder there — filled only when the
e-mail is sent — used to reach the built file inside that `style`, where
Maizzle's own CSS handling reads the stray `{` and `}` as its own syntax and
silently cuts the attribute short, corrupting the markup rather than failing.
The build now stops instead.
**Fix:** pass a number with `v-bind`; an avatar's size is chosen when the
e-mail is built, never per recipient:

```vue
<NxAvatar :size="48" />
```

### `NxAvatarGroup: max must be a number known when the e-mail is built — a placeholder is filled only when it is sent`

**When:** `maizzle build`, on a template whose `<NxAvatarGroup>` is given a
placeholder or any value that is not a number:
`<NxAvatarGroup :max="placeholder('max')">`.
**Why:** `max` decides, when the e-mail is built, how many avatars show and
how many the "+N" reads. A placeholder there used to be silently treated as
`0`: every avatar vanished, and "+N" over-counted them. The build now stops
instead.
**Fix:** pass a number with `v-bind`; `max` is chosen when the e-mail is
built, never per recipient:

```vue
<NxAvatarGroup :max="4">…</NxAvatarGroup>
```

### `NxLayout: width must be a number known when the e-mail is built — a placeholder is filled only when it is sent`

**When:** `maizzle build`, on a template whose `<NxLayout>` is given a
placeholder or any value that is not a number:
`<NxLayout :width="placeholder('width')">`.
**Why:** the card's width is written into Outlook's fallback table and the
card's own layout, computed when the e-mail is built. A placeholder there
used to reach both, silently corrupting the Outlook fallback and dropping the
card's max-width. The build now stops instead.
**Fix:** pass a number with `v-bind`; a layout's width is chosen when the
e-mail is built, never per recipient:

```vue
<NxLayout :width="600">…</NxLayout>
```

### `NxCountBadge: count must be a number known when the e-mail is built — a placeholder is filled only when it is sent`

The prop named is `count` or `max`.

**When:** `maizzle build`, on a template whose `<NxCountBadge>` is given a
placeholder or any value that is not a number:
`<NxCountBadge :count="placeholder('unread')">Inbox</NxCountBadge>`, or
`<NxCountBadge count="3">` (a string, without the `:`).
**Why:** whether the badge shows, and whether it reads `99+`, is decided when
the e-mail is built; a placeholder is only filled when it is sent. Rather than
draw a badge that says `{{ unread }}`, the build stops.
**Fix:** pass a number with `v-bind`. For a count that differs per
recipient, write it in an `<NxBadge>`, whose text a placeholder fills:

```vue
<template>
  <NxCountBadge :count="3">Inbox</NxCountBadge>
  <NxTypography>Inbox <NxBadge variant="error">{{ placeholder('unread') }}</NxBadge></NxTypography>
</template>
```

### `NxKindBadge: glyph must be known when the e-mail is built — a placeholder is filled only when it is sent`

**When:** `maizzle build`, on a template whose `<NxKindBadge>` has a
placeholder in its `glyph`: `<NxKindBadge kind="action" :glyph="placeholder('mark')" />`.
**Why:** the glyph is written into the badge when the e-mail is built; a
placeholder is only filled when it is sent, and a badge is decoration a
recipient's value should not decide. The build stops rather than write
`{{ mark }}` in a circle.
**Fix:** give a glyph known at build time, or leave `glyph` out for the kind's
own (`⚠︎`, `✓`, `→`):

```vue
<template>
  <NxKindBadge kind="action" glyph="+" />
</template>
```

### `NxKindBadge: kind must be security, success or action, not danger`

**When:** `maizzle build`, on a template whose `<NxKindBadge>` or
`<NxLayout kind>` names a kind the badge does not have (`danger`, or a typo).
The message ends with the value it got.
**Why:** each kind has its own ground, glyph and dark colours (the
`color-kind-*` tokens); no other name has any. The editor refuses the same
mistake at type-check time.
**Fix:** use `security`, `success` or `action`:

```vue
<template>
  <NxLayout kind="security">
    <NxTypography>New sign-in</NxTypography>
  </NxLayout>
</template>
```

### `NxOptional: value must be one whole {{ placeholder }} or a literal, not text around a placeholder`

**When:** `maizzle build`, on a template whose `<NxOptional value>` holds a
placeholder with text around it (`https://x/{{ id }}`).
**Why:** the markers name one variable (`<!--nx:if id-->`); a mixed value
names none, and no later step could tell whether the section exists.
**Fix:** pass the whole placeholder, or a literal:

```vue
<NxOptional value="{{ logoUrl }}"><img src="{{ logoUrl }}" height="32"></NxOptional>
```

### A marker is broken across two lines (`<!--nx:end\nlogoUrl-->`)

**When:** in a built file, with `@softistx/mail-ui` before 1.2.1, once the
project minifies (`productionConfig`, `html-crush`'s `lineLengthLimit`) or
prettifies (`html.format`, `printWidth`).
**Why:** both wrap a long line at a space, and the marker holds one. A resolver
that reads the documented bytes misses it.
**Fix:** update `@softistx/mail-ui`: `ui()` writes every `nx:` marker back on
one line, as `<!--nx:if NAME-->`, `<!--nx:unless NAME-->` and
`<!--nx:end NAME-->`, whatever the formatting options. Rebuild the e-mails.

### `NxHighlightText: query must be text known when the e-mail is built — a placeholder is filled only when it is sent`

**When:** `maizzle build`, on a template whose `<NxHighlightText>` has a
placeholder in its `query`:
`<NxHighlightText :text="t('search.results')" :query="placeholder('search')" />`.
**Why:** the matches are marked when the e-mail is built; a placeholder is only
filled when it is sent, so there is nothing to match yet. A placeholder in
`text` is fine: it is written whole, and never marked.
**Fix:** mark a query known at build time, or write the text without
highlighting:

```vue
<template>
  <NxHighlightText :text="t('search.results', { name: placeholder('name') })" query="invoice" />
</template>
```

### `NxIconButton: icon must be known when the e-mail is built — a placeholder is filled only when it is sent`

**When:** `maizzle build`, on a template whose `<NxIconButton>` has a
placeholder in its `icon`: `<NxIconButton :href="placeholder('link')" :icon="placeholder('iconUrl')" />`.
**Why:** whether `icon` is an image or a character is decided when the e-mail
is built, from its start (`http://` or `https://`); a placeholder is only
filled when it is sent. Rather than write a URL as text, the build stops.
**Fix:** give an icon known at build time, or put the image in the default
slot, where the renderer checks its URL when it fills it:

```vue
<template>
  <NxIconButton :href="placeholder('link')" aria-label="Open">
    <img :src="placeholder('iconUrl')" width="16" height="16" alt="">
  </NxIconButton>
</template>
```

### `NxRating: modelValue must be a number known when the e-mail is built — a placeholder is filled only when it is sent`

The prop named is `modelValue` or `max`.

**When:** `maizzle build`, on a template whose `<NxRating>` is given a
placeholder or any value that is not a number:
`<NxRating :model-value="placeholder('stars')" />`,
`<NxRating model-value="4" />` (a string, without the `:`).
**Why:** the stars are drawn, filled or muted, when the e-mail is built; a
placeholder is only filled when it is sent. Rather than draw five empty
stars, the build stops.
**Fix:** pass a number with `v-bind`. For a rating that differs per
recipient, write it as text, which a placeholder fills:

```vue
<template>
  <NxRating :model-value="4" />
  <NxTypography>{{ t('review.rated', { stars: placeholder('stars') }) }}</NxTypography>
</template>
```

### `NxEventChip: color must be a colour of the theme, as success, or a hex colour, as #0f766e — the build mixes its tint`

**When:** `maizzle build`, on a template whose `<NxEventChip>` is given a
`color` that is neither a colour of the theme nor a hex colour:
`color="teal"`, `color="var(--color-primary)"`, `color="rgb(15 118 110)"`,
`:color="placeholder('calendarColor')"`.
**Why:** material-vue mixes the colour at 18% over nothing, which a mail
client would not draw. The chip's ground is mixed when the e-mail is built,
into a plain colour: the build can mix a colour of the theme (its 20% tint)
or a hex one, not a name, a variable or a value only known at send time.
**Fix:** name a colour of the theme, or write the hex value — `#rgb` or
`#rrggbb`:

```vue
<template>
  <NxEventChip title="Review" color="success" />
  <NxEventChip title="Offsite" color="#0f766e" />
</template>
```

### `NxOpeningHours: dayOfWeek must be a whole number from 0 (Sunday) to 6 (Saturday)`

**When:** `maizzle build`, on a template whose `<NxOpeningHours>` holds a
day whose `dayOfWeek` is not `0` to `6`: `{ dayOfWeek: 7 }` for Sunday,
`{ dayOfWeek: '1' }` (a string), `{ dayOfWeek: 1.5 }`.
**Why:** as in material-vue, `0` is Sunday and `6` Saturday; another value
names no day, and the tile would have no title.
**Fix:** number the days from `0`, Sunday:

```vue
<template>
  <NxOpeningHours :data="[{ dayOfWeek: 0, isClosed: true }, { dayOfWeek: 1, openTime: '09:00', closeTime: '18:00' }]" />
</template>
```

### `NxContacts: type must be EMAIL, FAX, MOBILE, PHONE or WEBSITE`

**When:** `maizzle build`, on a template whose `<NxContacts>` holds a
contact of another `type`: `{ type: 'email', value: 'hello@acme.example' }`
(lower case), `{ type: 'LINKEDIN', … }`.
**Why:** the type chooses the tile's title and its link (`mailto:`, `tel:`,
the website itself); material-vue's `ContactType` has these five values, in
capitals.
**Fix:** write one of the five, in capitals; for anything else, give the
contact a `label` and the closest type — `WEBSITE` for a profile page:

```vue
<template>
  <NxContacts :data="[{ type: 'WEBSITE', value: 'https://www.linkedin.com/company/acme', label: 'LinkedIn' }]" />
</template>
```

## Upgrading

### `i18n: en: welcome calls t('common.avatarGroup.more'), which is not a key of the catalogues`

**When:** after upgrading `@softistx/mail-ui` to a version whose shared
`common.*` messages moved to `kebab-case` keys (0.3), on your own override in
`locales/<locale>.json`, or a template of your own that still calls the old
`camelCase` key.
**Why:** `@softistx/mail-i18n` accepts a `camelCase` or a `kebab-case` key, so
this is not a format refusal — but the specific key moved, `avatarGroup`
becoming `avatar-group` (and the same for `ofTarget`, `thisPeriod`,
`lastPeriod`, `seeAlso`, `countBadge`, `fileList`, `postalAddress`,
`openingHours`). An override under the old key is not an error by itself —
it becomes a key of its own that no component reads. **This is silent only
in the fallback locale**: an override under the old key in the fallback
locale's own file (`locales/en.json`) builds without complaint, until a
component's own call to the new key finds nothing under the old one. The
same override in another locale's file is not silent — the fallback
locale's catalogue never gained the old key, so the build fails
immediately, naming the locale and the key:

```
i18n: fr: common.avatarGroup.more is not a key of en, the fallback locale
```

**Fix:** rename the key in your override, from `common.avatarGroup.more` to
`common.avatar-group.more` and so on for the others — see the package's
changeset for the full old → new list:

```json
// locales/en.json — before
{ "common": { "avatarGroup": { "more": "+{count}" } } }
```

```json
// locales/en.json — after
{ "common": { "avatar-group": { "more": "+{count}" } } }
```

## Traps: a build that succeeds and is wrong

### A tint written with an alpha (`bg-primary/15`) is missing in Outlook

**When:** `maizzle build` succeeds, and an element written with a colour and
an opacity — `bg-primary/15`, `border-error/50` — has
`background-color: rgba(72, 80, 150, .15)` in its style. Outlook on Windows
shows no background there.
**Why:** Outlook drops a colour with an alpha. And Maizzle rewrites the class
`bg-primary/15` to `bg-primary-15` in the HTML, so in the same template the
`rgba()` also lands on elements written with the package's `bg-primary-15`.
**Fix:** write the theme's tint, which is the same colour mixed over the
background into a plain hex value:

```vue
<td class="bg-primary-15">…</td>   <!-- not bg-primary/15 -->
```

Each colour of the theme (`primary`, `secondary`, `info`, `success`,
`warning`, `error`, `foreground`) has the tints `-5`, `-10`, `-15`, `-20`,
`-25`, `-40` and `-50`, for `bg-`, `text-` and `border-`.

### A side border (`border-b`) is gone, and the style ends with `border: 0`

**When:** `maizzle build` succeeds, and an element written as
`border-0 border-b border-solid border-primary-40` has no bottom border; its
style reads `border-bottom-style: solid; border-bottom-width: 1px; border: 0 solid #b6b9d5`.
**Why:** Maizzle merges the width, style and colour into one `border`
shorthand and writes it after the per-side declarations, so `border: 0` wins
over `border-bottom-width`. Without `border-0`, `border-solid` would draw the
other three sides at the default width instead.
**Fix:** leave out `border-0` and `border-solid`, and set the style of that
side only:

```vue
<td class="border-b [border-bottom-style:solid] border-border">…</td>
```

The style comes out as `border-bottom-width: 1px; border-bottom-style: solid;
border-color: …`, and the other sides have no width or style. `NxSummaryData` draws its rows this way.

### A project's own component does not replace the package's

**When:** `maizzle build` succeeds, and a template still renders the
package's `<NxBadge>` although the project has its own badge component.
**Why:** a project replaces a component by name: its file must be named as
the component, `Nx` prefix included, in the project's `components/` folder
(under `root`, when the config sets one), in kebab case or in Pascal case.
`components/badge.vue` is a different component, `<Badge>` — which is what
a copy of the package's `badge.vue` is, until renamed: ours are named without
the prefix, because `ui()` adds it.
**Fix:**

```
components/nx-badge.vue    → replaces <NxBadge> in every template
components/NxBadge.vue     → the same
```

The package's components carry the `Nx` prefix so that Maizzle's own
(`<Button>`, …) stay available; the project's override keeps it.

### An element placed directly in `NxCard` breaks the card

**When:** `<NxCard>` holds something other than its parts —
`<NxCard><p>Text</p></NxCard>`. The built HTML has the `<p>` straight inside
a `<table>`, which clients render out of place or drop.
**Why:** the card's body is a `<table>` of rows; each part (`NxCardHeader`,
`NxCardContent`, `NxCardFooter`) is one `<tr>`.
**Fix:** put the content in a part:

```vue
<NxCard>
  <NxCardContent><NxTypography>Text</NxTypography></NxCardContent>
</NxCard>
```

### `class="mb-0"` leaves the space under a boxed component (`NxAlert`, `NxCard`, `NxHero`, the metric cards…)

**When:** `<NxAlert class="mb-0">` still has 16px below it.
**Why:** these components put their `class` on the box inside, where it
styles the box; the space below is on the table around it.
**Fix:** replace the component with your own, copied from the package's, and
change its outer `mb-4` (`mb-2` on `NxListTile`) — see
[Replacing a component](guide/plugin.md#replacing-a-component). On
`NxTypography`, `NxSummaryData`, `NxTable`, `NxDescription`,
`NxAvatarGroup`, `NxProgress`, `NxSteps`, `NxTimeline` and `NxSeeAlso`,
`class="mb-0"` works. `NxHero`, `NxEntityHeader` and the metric cards
(`NxStatCard` to `NxBreakdownCard`) keep it, as `NxCard` does: their `class`
goes on the box.

### The editor says `Property 'brand' does not exist` in a template

`Property 'brand' does not exist on type 'ComponentPublicInstance<…>'`, in
the editor or in `vue-tsc`. The build is not affected: `brand` is there when
Maizzle renders.

**When:** editing a template, in an editor with Vue's language tools, or in
`vue-tsc`.
**Why:** the type of `brand` reaches the templates through
`.maizzle/nxgt-mail-ui.d.ts`, which `ui()` writes each time the config loads.
Either it has not been written yet — a fresh clone, before any
`maizzle prepare`, `serve` or `build` — or your `tsconfig.json` does not
include `.maizzle/*.d.ts`. A project that sets Maizzle's `root`, or a Laravel
project, has its `.maizzle/` elsewhere: include that one.
**Fix:** keep the starter's include and write the file once:

```json
{ "include": ["**/*.vue", ".maizzle/*.d.ts"] }
```

```sh
bunx maizzle prepare
```

See [Typed in the editor and in CI](guide/plugin.md#typed-in-the-editor-and-in-ci).

### Biome reports `parse` errors in a template as soon as you edit it

`Expected a property, a shorthand property, a getter, a setter, or a method but
instead found '{ t('welcome.title')'`, `type assertion are a TypeScript
only feature`, or `This class property name should be in camelCase` on a
component's tag — in the editor only; `biome check` reports nothing.

**When:** typing in a template that has no `<script>`, with Biome 2.5 as the
editor's linter.
**Why:** Biome's language server reads only the `<script>` of a `.vue` file
when it opens it, but re-reads a file without one as JavaScript from the first
change on. The template is fine; the editor's Biome is not reading it as Vue.
**Fix:** let Biome parse Vue templates — add this key to your existing
`biome.json` — then run **Biome: Restart** in the editor:

```json
{ "html": { "experimentalFullSupportEnabled": true } }
```

Biome then lints the templates too. A rule that cannot see a slot's text,
such as `useAnchorContent` on `<a><slot /></a>`, is silenced on its element:

```vue
<!-- biome-ignore lint/a11y/useAnchorContent: the link's text is the slot. -->
<a :href="href"><slot /></a>
```

### A tonal chip is unreadable in dark mode after setting `color-primary-dark`

(**Fixed** in the version that shipped `color-muted-dark`/
`color-muted-foreground-dark` alongside this fix — see this package's
`CHANGELOG.md`. The rest of this entry is for anyone on an older version.)

**When:** a project sets `color-primary-dark` — say, a near-white
`#fafafa`, for a brand whose primary would otherwise be unreadable on a dark
card — and a tonal `NxChip`/`NxButton`, or an outlined one's border, looks
wrong or invisible under `prefers-color-scheme: dark`.
**Why:** the primary tints (`color-primary-15-dark`, `-20-dark`, `-40-dark`,
`-50-dark`) aliased their light twin unconditionally — the same colour mixed
from `color-primary` over the **light** background — instead of being
recomputed from `color-primary-dark` over the dark one. A tonal chip's text is
`color-primary-dark` itself, so a near-white one over that unrelated,
still-near-white ground measured 1.28:1 — nowhere near readable.
`color-paper-dark` had the matching bug the other way: it mixed
`color-primary-dark` instead of the light `color-primary`, so a near-white
dark primary washed the whole page ground towards white too (1.02:1 against
the dark card).
**Fix:** upgrade `@softistx/mail-ui` to the version that fixed both — the tints
now follow `color-primary-dark` once it is set (12.7–13.2:1 for the tonal
text, 3.2–4.6:1 for the outlined border, in the reported case), and
`color-paper-dark` keeps mixing the light `color-primary` regardless. A
project that never sets `color-primary-dark` is unaffected either way.

### `NxCode`, `NxAvatarFallback` or a table's footer is unreadable in dark mode after setting `color-muted-dark`

(**Fixed** in the version that added a spec checking every dark text/ground
pair — see this package's `CHANGELOG.md`. The rest of this entry is for
anyone on an older version.)

**When:** a project sets `color-muted-dark` — say, a `#1e293b` step above a
`#0f172b` dark card — and `NxCode`'s digits, `NxAvatarFallback`'s initials or
a table's footer look wrong or barely visible under
`prefers-color-scheme: dark`.
**Why:** their ground (`bg-muted`) followed `color-muted-dark` as
documented, but their own text stayed pinned to the unflipped
`color-foreground` instead of following `color-muted-foreground-dark`
alongside it — a near-black light-mode foreground over the new dark ground
measured 1.36:1.
**Fix:** upgrade `@softistx/mail-ui` to the version that flips the text with the
ground (11.87:1 for the documented pair, `#e2e8f0` over `#1e293b`). Since this
version the theme's own defaults are the pair `#1e293b` and `#cbd5e1`, so a
project that sets neither gets light digits on a dark box. A project that set only `color-muted` used to get it in dark mode too: it now gets `#1e293b` and must also set `color-muted-dark` to keep the old look.

**Set `color-muted-dark` and `color-muted-foreground-dark` together.** Setting
only `color-muted-dark`, and leaving `color-muted-foreground-dark` at its
light default, does not fix this: `NxCode`'s text stays the light
`color-muted-foreground` (`#5f718a`), which measures 2.94:1 against a
`#1e293b` box — barely more readable than before. `#1e293b` with
`color-muted-foreground-dark: '#cbd5e1'` (9.85:1) is a good pair, as is the
documented `#e2e8f0` (11.87:1) above.

### An alert's or a banner's description is unreadable in dark mode

(**Fixed** in the same version as the entry above. The rest of this entry is
for anyone on an older version.)

**When:** a project sets `color-muted-dark`/`color-muted-foreground-dark`,
and `NxAlert`'s `primary`, `secondary`, `error`, `success`, `info` or
`warning` variant, or any `NxBanner`, has a description that is hard to read
under `prefers-color-scheme: dark` — reported at 1.16:1 for a warning alert.
**Why:** the description flipped to `color-muted-foreground-dark`
unconditionally, but these variants' and tones' own ground is a light tint
with no dark twin at all — it never flips. A text colour must flip only if
its own ground does; only `NxAlert`'s `foreground` variant's ground
(`bg-muted`) actually has one.
**Fix:** upgrade `@softistx/mail-ui` to the version that stops flipping the
description (and `NxEventChip`'s compact title, `NxListTile`'s subtitle and
disabled title, and `NxHero`'s description — the same bug, each over its own
never-flipping ground) — back to the light-mode contrast (4.46:1 for the
reported warning alert), in both modes, exactly as before `color-muted-dark`
existed.

### `NxLink` is unreadable in light mode, or in dark mode

**When:** `<NxLink>` (or `<NxStatusIndicator tone="info">`) is hard to read
against the card, in light mode, in dark mode, or a `color-info` you raised to
fix one made the other worse.
**Why:** the defaults pass: `color-info` is `#005bb4` in light mode (6.66:1
on the white card, 6.17:1 on the page) and `color-info-dark` is `#54a2ff` in
dark mode (6.78:1 on the default dark card), both over WCAG AA's 4.5:1. A
`color-info` of your own can fail on one side: raising it for the light card
pushes the dark side's contrast down, since a darker blue reads worse against
a dark card.
**Fix:** give dark mode its own value with `color-info-dark` (and, for text on
an info-coloured ground, `color-info-foreground-dark`), rather than reusing
`color-info`:

```ts
ui({
  brand: { name: 'Acme' },
  theme: { 'color-info-dark': '#93c5fd' }, // 9.89:1 on the default color-card-dark
});
```

This flips `NxLink` and `NxStatusIndicator`'s `info` tone, which sit directly
on the card or the page background — always flips. `NxAlert`'s `info` variant
and `NxTimeline`'s `info` marker keep the light colour: their own ground
(`bg-info-5`, `bg-info-15`) has no dark twin. See
[Dark mode](guide/dark-mode.md#which-tokens-have-a-dark-value).

### A bug in `@softistx/mail-ui` itself

A component that renders differently from what its props ask for, a colour
left as `oklch()`, `var(--…)` or `color-mix()` in the built HTML, or a theme
override that does not reach the tints of its colour, is a bug in this
package. Open an issue on
[`softistx/nxgt-mail`](https://github.com/softistx/nxgt-mail/issues) with the
message or the built HTML, the package version, the Maizzle version, and the
smallest template that reproduces it — never a real address or link.
