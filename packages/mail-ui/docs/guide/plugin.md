# The plugin

This page is for adding `ui({ brand, theme })` to a project: what it gives
every template, the options it checks, and how a project replaces one of its
components or its layout.

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { ui } from '@softistx/mail-ui';

export default defineMailConfig({
	plugins: [ui({ brand: { name: 'Acme', url: 'https://acme.example' } })],
});
```

```vue
<!-- emails/welcome.vue -->
<template>
  <NxLayout preheader="Your account is ready">
    <NxTypography variant="headline-small">Welcome to {{ brand.name }}</NxTypography>
    <NxButton href="https://acme.example/start">Get started</NxButton>
  </NxLayout>
</template>
```

`maizzle build` writes `dist/welcome.html`: `Acme` at the top, linked to
`https://acme.example`, the heading and the button on a white card, and
`Acme` again in the footer.

## The signature

```ts
import type { MailPlugin } from '@softistx/mail-config';

interface Brand {
	readonly name: string;
	readonly url?: string;
	readonly supportUrl?: string; // http(s), mailto: or one {{ placeholder }}
	readonly logo?: {
		readonly src: string; // absolute URL or one {{ placeholder }}
		readonly width?: number; // pixels, default the image's own
		readonly height?: number; // pixels, 1 to 32, default 32
		readonly alt?: string; // default the brand's name
		readonly darkSrc?: string;
	};
}

interface UiOptions {
	readonly brand: Brand;
	readonly theme?: Readonly<Record<string, string>>;
}

function ui(options: UiOptions): MailPlugin;
```

The plugin it answers, named `ui`, does four things (and sets `css.purge`'s
list of kept comments, see [Optional sections](#optional-sections)):

- registers every component of the package's `components/` folder under the
  prefix `Nx` (`card-header.vue` is `<NxCardHeader>`); Maizzle's own stay
  available (`<Button>`, `<Spacer>`);
- gives every template `brand`, the brand as passed;
- provides the brand and the theme's CSS to the components, under
  [`UI_CONTEXT`](#your-own-layout--ui_context);
- resolves the tags of a `.vue` file installed in `node_modules` — its own
  components, and a package's templates such as `@softistx/mail-presets`' — see
  [Components from a package](#components-from-a-package).

It sets no build event, and no list but the three `defineMailConfig` joins
(`components.source`, `vite.plugins`, `vue.plugins`), so it drops nothing
another plugin or your config sets. See
[`@softistx/mail-config`](https://github.com/softistx/nxgt-mail/blob/develop/packages/mail-config/docs/guide/config.md)
for how plugins merge.

## Options

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `brand` | `Brand` | — (required) | Who sends the e-mail: `<NxLayout>`'s header and footer, and `brand` in templates |
| `brand.name` | `string` | — (required) | The header's text when there is no logo; the footer's, always |
| `brand.url` | `string` | none | Where the header and the footer's name link to. Without it, neither is a link |
| `brand.supportUrl` | `string` | none | The footer's help link, "Need help? Contact us": an absolute `http(s)` URL, a `mailto:` address, or one whole `{{ placeholder }}` — see [Optional sections](#optional-sections) |
| `brand.color` | `#rrggbb` or `BRAND_COLOR_AT_SEND` | none (neutral button, blue links) | The brand colour: the button's ground, its text white or near-black at AA, the page's tints, and the inline links, nudged to AA on the card and the paper in light and dark. A `theme` token overrides it. `BRAND_COLOR_AT_SEND` builds for a colour chosen at send time — see [A colour chosen at send time](#a-colour-chosen-at-send-time) |
| `brand.logo.src` | `string` | — (required in `logo`) | The header's image, instead of the name: an absolute URL, or one whole `{{ placeholder }}` known at send time — see [Optional sections](#optional-sections) |
| `brand.logo.width` | `number` | the image's own | The image's `width` attribute, in pixels |
| `brand.logo.height` | `number` | `32` | The image's height, a whole number from 1 to 32: the header is 32px tall at most |
| `brand.logo.alt` | `string` | `brand.name` | The image's `alt` |
| `brand.logo.darkSrc` | `string` | none | Shown instead of `src` under dark mode — see [Dark mode](dark-mode.md) |
| `theme` | `Record<string, string>` | `{}` | Tokens of `theme.css` to override, including a `-dark` one — see [The theme](theme.md) and [Dark mode](dark-mode.md) |

`brand.color` makes the button and the links the brand's:

```ts
ui({ brand: { name: 'Acme', color: '#6366f1' } });
```

The button's ground is the colour, its text white or near-black, whichever
reads at 4.5:1 or more; a colour that fits neither (`#6366f1` is 4.47:1 with
white) is darkened to the first shade white reads on. Inline links take it
too, nudged to AA on the card, the page and the dark card, through
`color-link` and `color-link-dark`. Without it the neutral button and the blue
links stay. A `theme` token overrides what the colour sets. `#rrggbb` only:
`#fff` is refused, an uppercase `#6366F1` is accepted.

### A colour chosen at send time

A package that ships prebuilt e-mails cannot know its consumer's colour. Build
once with `BRAND_COLOR_AT_SEND`, and let the run time choose:

```ts
import { BRAND_COLOR_AT_SEND, ui } from '@softistx/mail-ui';

ui({ brand: { name: 'Acme', color: BRAND_COLOR_AT_SEND } });
```

```ts
import { recolor } from '@softistx/mail/brand-color'; // no dependency, no Node built-in

const html = recolor(builtHtml, '#0f766e'); // before the {{ }} values are filled
```

- **26 colour slots.** Every colour the brand colour sets (the button's
  ground and text, the tints, the paper, the link and its hover tint, and
  their dark twins: see [the theme](theme.md#the-colour-slots)) is built as a
  reserved `#f10d10` to `#f10d29`, which no CSS step shortens, mixes or
  renames, and a marker `<!--nx:brand-colors 1 …-->` before `</head>` records
  the grounds they are reached on.
- **`recolor` is the build, later.** `recolor(atSendBuild, '#0f766e')` equals,
  byte for byte, the build made with `color: '#0f766e'`: a literal colour goes
  through the same slots, and the build fills them itself. The marker is
  removed, so the result is not recoloured twice.
- **What it refuses.** `theme.color-primary` (the colour sets it), and a
  `color-background`, `color-card`, `color-background-dark` or
  `color-card-dark` that is not `#rrggbb`: the link and the dark button are
  reached at AA on those, so `recolor` must know them. They are recorded in
  the marker. Any other token of `theme` still wins its own; a `theme` value
  in the `#f10d..` family is refused.
- **The neutral build is unchanged.** Without `brand.color`, the output is
  byte for byte what it was.
- **Readability.** Dark links, labels and callout text are lifted to 7:1 on
  the dark card when the grounds allow it (4.5:1 otherwise); a brand with no
  hue is lifted to 11:1 ([Dark mode](dark-mode.md#the-dark-shades-of-a-brand-colour)).
- **A literal colour with a slot token overridden** (`theme: { 'color-link': … }`)
  or a ground that is not `#rrggbb` sets six tokens (the button, its text and
  the links) from the same maths, best effort and never a refusal; the theme
  wins token by token and nothing is slotted.

### `brand.url` and `brand.logo.src` are absolute

```ts
ui({
	brand: {
		name: 'Acme',
		url: 'https://acme.example',
		logo: { src: 'https://acme.example/logo.png', width: 96 },
	},
});
```

A mail client opens the e-mail far from your site: it resolves no relative
URL, and `/logo.png` would show nothing. Both are refused unless they start
with `http://` or `https://`. The header then shows:

```html
<a href="https://acme.example" …><img src="https://acme.example/logo.png" width="96" height="32" alt="Acme" …></a>
```

### The header and the footer

The header shows the logo, 32px tall (`height="32"`, `max-height:32px`; 120px wide when neither `width` nor `height` is given), or
the brand's name as a wordmark (24px, weight 600) when there is no logo; either is aligned with the card's left edge. The
footer holds, in order:

1. the reason (`reason` of `<NxLayout>`, default `common.footer.why`);
2. "Sent by {brand}" (`common.footer.sent-by`), the name linked when
   `brand.url` is set. `<NxLayout sentBy>` forces it on or off; by default it
   is on when the project's catalogues have the key (`uiFooterCatalogues` has
   it for `en` and `fr`: list it beside `uiCatalogues`), and a project without
   it keeps building and shows the bare name. `sentBy` set to `true` fails the build when the key is missing;
3. the help link, when `brand.supportUrl` is set: "Need help? Contact us"
   (`common.footer.help`) in the HTML, and the line "Need help? {url}"
   (`common.footer.help-text`) in the `.txt`, both in `uiFooterCatalogues`. Each
   is read behind `has`: a project that does not list them just gets no help
   line. A project that lists them and builds another locale writes the three
   footer keys in that locale too.

### Optional sections

A logo or a help link only known when the e-mail is sent is written as a
placeholder:

```ts
ui({
	brand: {
		name: '{{ brand }}',
		supportUrl: '{{ supportUrl }}',
		logo: { src: '{{ logoUrl }}' },
	},
});
```

`<NxOptional value="{{ x }}">…</NxOptional>` (used by the layout; free for
your own templates) writes its slot between two comments:

```html
<!--nx:if logoUrl--><img src="{{ logoUrl }}" …><!--nx:end logoUrl-->
<!--nx:unless logoUrl-->{{ brand }}<!--nx:end logoUrl-->
```

- `nx:if x` holds what exists when `x` is given; `nx:unless x` (the `negate`
  prop) holds what shows when it is not — the wordmark.
- The markers hold no braces: the manifest lists `logoUrl` once, from the
  image and the link, and counts no variable for a marker.
- `ui()` adds `nx:` to the comments email-comb keeps when it purges (with the
  Outlook conditionals), so they survive the minified build too.
  `defineMailConfig` joins that list with the project's own entries, and a
  project's `css.purge: true` keeps it.
- `@softistx/mail` does not read them. The consumer resolves them before it
  renders, by the contract below.
- A literal value needs none of this: `<NxOptional value="">` writes nothing,
  `<NxOptional value="x">` writes its slot, and no marker.
- `logo.darkSrc` cannot go with a placeholder `logo.src`: an optional logo has
  one image.

#### The marker contract

What a consumer that resolves the markers can rely on:

- **Grammar.** Exactly these bytes, with one space between the keyword and the
  name and none inside the comment otherwise: `<!--nx:if NAME-->`,
  `<!--nx:unless NAME-->` and `<!--nx:end NAME-->`, where `NAME` matches
  `[a-z][a-zA-Z0-9]*` (the name of a placeholder, without braces). An
  `nx:end` closes the section with the same name, matched by name.
  The build keeps them on one line: `ui()` writes a marker back in these
  bytes after minify or prettify has wrapped a long line (a `lineLengthLimit`
  or a `printWidth`, whatever the project sets), so a resolver needs no
  white-space tolerance.
- **Nesting.** A section may hold sections of other names. The same name never
  nests in itself; it may follow itself in sequence (the logo's `nx:if` and
  its wordmark's `nx:unless` are two sections of `logoUrl`, one after the
  other).
- **Resolving, in order.** For each `NAME` the caller leaves out (absent,
  `undefined` or empty): remove every `nx:if NAME` section up to its
  `nx:end NAME`, keep the content of every `nx:unless NAME` section; for a
  `NAME` the caller gives, the reverse. Then remove the markers themselves.
  The three kinds are plain HTML comments, so a client that sees one left
  shows nothing.
- **The manifest.** Remove an absent `NAME` from the e-mail's `variables`
  (and `urlVariables`) before checking the values: the build counted it from
  the content of its `nx:if` section, and it is not required once that section
  is gone.
- **The `.txt` holds no marker.** Its rule is to drop every line holding an
  absent `{{ NAME }}`. That is only safe for a slot whose every line carries
  `{{ NAME }}`, so an `<NxOptional>` slot for a placeholder is **one line that
  carries it** in the plain-text part (the layout's help line does:
  `Need help? {{ supportUrl }}`), written in `<Plaintext>`. A slot of several
  lines would leave the lines without `{{ NAME }}` behind.
- **The purge.** `ui()` keeps comments that start `nx:` through the purge
  step, also with a project's own `css.purge` object; the project's own
  entries are joined to it, never replace it (a build spec checks it).

### The logo in classic Outlook

Classic Outlook for Windows ignores `height` and `max-height` on an image and
draws it at its own pixel size. Give `brand.logo.width` together with
`height` so it keeps the logo's proportions there. Without `width` and without
`height`, the image is 120px wide, as it always was, and keeps its
proportions; as soon as you give one of them, the logo is `height` (default
32) tall and its width is yours or its own.

### The brand is fixed when `ui()` is called

`ui()` keeps a frozen copy of `brand`: changing the object you passed, after
the call, changes nothing in the e-mails.

## `brand` in templates

```vue
<template>
  <NxTypography>Thanks for joining {{ brand.name }}.</NxTypography>
  <NxLink v-if="brand.url" :href="`${brand.url}/help`">Help</NxLink>
</template>
```

`brand` is a Vue global property, read-only. It is known at build time, so a
template may branch on it, unlike a placeholder.

### Typed in the editor and in CI

`ui()` writes `.maizzle/nxgt-mail-ui.d.ts` each time the config loads —
`maizzle prepare` (the starter's `postinstall`), `maizzle serve`,
`maizzle build` — only when its text changed, and only on the main thread of
a parallel build:

```ts
// .maizzle/nxgt-mail-ui.d.ts, generated
// Generated by @softistx/mail-ui each time the config loads. Never edited, never committed:
// it gives the templates `brand`.
import type {} from '@softistx/mail-ui';
```

That import loads the package's declaration of `brand` on Vue's template
properties:

```ts
declare module 'vue' {
	interface ComponentCustomProperties {
		readonly brand: Brand;
	}
}
```

The file is needed because the starter's `tsconfig.json` includes `**/*.vue`
and `.maizzle/*.d.ts`, not `maizzle.config.ts`: nothing the config imports
reaches the editor otherwise. Keep that include, and run `maizzle prepare`
once after installing:

```jsonc
// tsconfig.json — the official starter's
{ "include": ["**/*.vue", ".maizzle/*.d.ts"] }
```

```jsonc
// package.json
{ "scripts": { "postinstall": "maizzle prepare", "typecheck": "vue-tsc --noEmit" } }
```

Vue's language tools (the **Vue - Official** extension, `vue-tsc`) then check
`brand` in every template:

```vue
<template>
  <NxTypography>Welcome to {{ brand.nam }}</NxTypography>
  <!-- Property 'nam' does not exist on type 'Brand'. Did you mean 'name'? -->
</template>
```

`.maizzle/` is in the starter's `.gitignore`, and the file is written under
the directory `maizzle` runs in — run it from the project root. The keys of
`t` are typed by `@softistx/mail-i18n`'s own generated file: see its guide,
[Editor and type checking](https://github.com/softistx/nxgt-mail/blob/develop/packages/mail-i18n/docs/guide/editor.md).

A project that sets Maizzle's `root`, or a Laravel project (whose types
Maizzle writes to `resources/js/types/maizzle`), must include the
`.maizzle/*.d.ts` of the folder `maizzle` runs in itself. If the editor says
`Property 'brand' does not exist`, see
[the troubleshooting entry](../troubleshooting.md#the-editor-says-property-brand-does-not-exist-in-a-template).
If Biome is the editor's linter, set `html.experimentalFullSupportEnabled` in
`biome.json`, or it reads a template without `<script>` as JavaScript once you
edit it — see
[Biome reports `parse` errors](../troubleshooting.md#biome-reports-parse-errors-in-a-template-as-soon-as-you-edit-it).

## Replacing a component

A file in your project's `components/` named as one of our tags,
`nx-badge.vue` for `<NxBadge>`, replaces it in every template:

```vue
<!-- components/nx-badge.vue -->
<template>
  <span class="rounded-sm bg-primary px-2 text-xs text-primary-foreground"><slot /></span>
</template>
```

The theme's tokens (`bg-primary`, `rounded-sm`) work in it, since it renders
inside `<NxLayout>`. To start from ours, copy it from the package — its
folder is `COMPONENTS_DIR`:

```ts
import { COMPONENTS_DIR } from '@softistx/mail-ui';

console.log(COMPONENTS_DIR); // /…/node_modules/@softistx/mail-ui/components
```

Ours are named without the prefix, which `ui()` adds: `badge.vue` is
`<NxBadge>` (`nx-button.vue` and `nx-spacer.vue` keep it, being built on
Maizzle's `<Button>` and `<Spacer>`).
Your `components/` has no prefix, so **rename the copy with the tag's whole
name**, `nx-badge.vue`: a `components/badge.vue` is `<Badge>`, a component of
its own, and replaces nothing.

A copied component imports `./ui` for its shared types; copy `ui.ts` from the
same folder beside it, or inline what it uses.

## Components from a package

Maizzle finds the component behind a tag (`<NxButton>`, `<Container>`) with
`unplugin-vue-components`, which skips every file under `node_modules`. Left
alone, our components — installed from npm — and a package's templates, as
`@softistx/mail-presets` ships them, would render as an empty document, and the
build would pass.

`ui()` adds its own resolver to Maizzle's Vite config for those files: a
`.vue` file under `node_modules`, Maizzle's own excepted. It looks a tag up in
this order:

1. your project's `components/`: the file Maizzle names as the tag,
   `nx-badge.vue` or `NxBadge.vue` for `<NxBadge>` — so a component you
   replace is replaced in a package's templates too;
2. ours, in `COMPONENTS_DIR`, named without the prefix (`badge.vue`);
3. Maizzle's built-ins (`Container`, `Spacer`, `Button`, …).

Only the top level of your `components/` counts there: a component in a
subfolder (`components/brand/logo.vue`, `<BrandLogo>`) or in a
`components.source` folder is found in your own templates, not inside an
installed one. Put a component that replaces ours at the top of
`components/`. Under `maizzle serve`, restart after adding one.

Nothing to write for it: listing `ui()` is enough, and a package's templates
need no import of their components.

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { presets } from '@softistx/mail-presets';
import { ui, uiCatalogues } from '@softistx/mail-ui';

const mails = presets();

export default defineMailConfig({
	plugins: [
		ui({ brand: { name: 'Acme' } }), // resolves <NxLayout> in the installed templates
		i18n({
			locales: ['en', 'fr'],
			catalogues: [uiCatalogues, mails.catalogues],
			templates: [mails.templates],
		}),
	],
});
```

`ui()` resolves those tags with Maizzle's own resolver, so they resolve as in
a project's template: the project's `components/` and its subfolders
(`components/brand/logo.vue` is `<BrandLogo>`), every `components.source`
folder with its prefix, then Maizzle's built-ins, in Maizzle's order. Without
that resolver — a Maizzle other than 6 — the build fails with
`ui: no component resolver of Maizzle was found — is @maizzle/framework 6 installed?`.

With `@softistx/mail-i18n`, an e-mail that still renders empty — a tag none of
the three places has — fails the build:
`i18n: en/welcome.html is empty — a tag of its template resolved to no
component; list the plugin that brings it, as ui()`.

## Your own layout — `UI_CONTEXT`

Replace `<NxLayout>` the same way, with `components/nx-layout.vue`. Read the
brand and the theme's CSS from `UI_CONTEXT`, so `ui({ theme })` still applies
to every component inside:

```vue
<!-- components/nx-layout.vue -->
<script setup lang="ts">
import { type UiContext, UI_CONTEXT } from '@softistx/mail-ui';
import { inject } from 'vue';

const { brand, css } = inject(UI_CONTEXT) as UiContext;
const style = `@import "@maizzle/tailwindcss";\n${css}`;
</script>

<template>
  <Html lang="en">
    <Head>
      <meta name="color-scheme" content="light">
      <style v-html="style"></style>
    </Head>
    <Body class="bg-background font-sans">
      <Container class="px-6 py-8">
        <p class="m-0 mb-6 text-lg font-semibold text-primary">{{ brand.name }}</p>
        <slot />
      </Container>
    </Body>
  </Html>
</template>
```

```ts
const UI_CONTEXT = 'nxgt:mail-ui';

interface UiContext {
	readonly brand: Brand;
	/** theme.css, then an @theme block of the overrides. */
	readonly css: string;
}
```

The theme is not a stylesheet link: a mail client loads none. Its tokens go
in the layout's `<style>` under the Tailwind import, and Maizzle inlines the
result.

## Errors

`ui()` throws a bare `TypeError` when `maizzle.config.ts` loads:

| Message | Cause |
| --- | --- |
| `ui: options must be an object, as { brand: { name: 'Acme' } }` | `ui()` called with nothing, or not an object |
| `ui: brand must be an object, as { name: 'Acme', url: 'https://acme.example' }` | No `brand`, or `brand: 'Acme'` |
| `ui: brand.name must be the name the e-mails show` | No `name`, or a blank one |
| `ui: brand.url must be an absolute http(s) URL` | `url: '/home'`, `url: 'acme.example'` |
| `ui: brand.logo.src must be an absolute http(s) URL or one {{ placeholder }} — a mail client loads nothing relative` | `logo: 'logo.png'`, `logo: { src: 'logo.png' }`, or `src: 'https://x/{{ a }}'` |
| `ui: brand.logo.width must be a width in pixels` | `0`, `1.5`, `'96'` |
| `ui: brand.logo.height must be a height in pixels from 1 to 32` | `0`, `33`, `1.5`, `'32'` |
| `ui: brand.logo.darkSrc cannot go with a {{ placeholder }} brand.logo.src — an optional logo has one image` | `darkSrc` beside `src: '{{ logoUrl }}'` |
| `ui: brand.supportUrl must be an absolute http(s) URL, a mailto: address or one {{ placeholder }}` | `'/help'`, `'help@acme.example'`, `'tel:123'` |
| `ui: brand.logo.alt must be a string` | `alt: 1` |
| `ui: brand.logo.darkSrc must be an absolute http(s) URL — a mail client loads nothing relative` | `darkSrc: 'logo-dark.png'` |
| `ui: brand.color must be a colour as #rrggbb, or BRAND_COLOR_AT_SEND` | `color: '#fff'`, `'violet'`, `'later'`, a number |
| `ui: theme.color-primary cannot be set with brand.color at send time — the colour sets it` | `color: BRAND_COLOR_AT_SEND` beside `theme: { 'color-primary': … }` |
| `ui: theme.color-card-dark must be #rrggbb with brand.color at send time — the colours are reached on it` | The same for `color-background`, `color-card` and `color-background-dark`, set to an `oklch()` value or a `var()` |
| `ui: theme.<token> uses a #f10d.. colour, which a brand colour reserves for its slots` | A `theme` value in the reserved family, with any `brand.color` |
| `ui: theme must be an object of tokens, as { 'color-primary': '#0f766e' }` | `theme: ['#0f766e']` |
| `ui: theme.color-primay is not a token of the theme — name one of theme.css without its --, as color-primary` | A misspelled token, or one written with its `--` |
| `ui: theme.color-primary must be a CSS value, as #0f766e or 8px` | An empty value, a number, or one holding `;`, `{`, `}`, `<`, `>`, a quote, a backslash, a CSS comment (`/*`, `*/`) or a line break |

```ts
ui({ brand: { name: 'Acme', url: '/home' } });
// TypeError: ui: brand.url must be an absolute http(s) URL
```

One plain `Error`, when the first installed file is built: no Maizzle
resolver was found among the Vite plugins, with a Maizzle other than 6.

```text
Error: ui: no component resolver of Maizzle was found — is @maizzle/framework 6 installed?
```

A component rendered without the plugin fails the build instead, naming
itself:

```text
Error: NxLayout: ui() is not in the plugins of defineMailConfig
```

It happens when the components are registered by hand from
`COMPONENTS_DIR` rather than through `ui()`. List `ui()` in the project's
`plugins`.

A tag that resolves to no component fails the build too, naming the tag as
written and the file it is written in — the template, a component, or an
installed template:

```text
Error: ui: <NxButon> in emails/welcome.vue is no component — check its name, or add the plugin or the components folder that brings it
```

Vue would render it as an unknown element, or as nothing, and warn only in
development. A component registered on the app (`app.component(…)` in a
plugin of `vue.plugins`) and Maizzle's own components resolve, and pass.
Only a name a component can have is checked — PascalCase, or kebab-case with
a `-`: an old HTML tag such as `<center>` and a namespaced one such as
`<o:p>` are written as they are. An
error thrown while a template renders fails the build under
`NODE_ENV=production` as in development: `ui()` sets Vue's
`app.config.throwUnhandledErrorInProduction`, where Vue would otherwise log
it and write the e-mail without the component.

## See also

- [Components](components.md) — every component, its props and its slots.
- [The theme](theme.md) — the tokens `theme` overrides.
- [Shared messages](messages.md) — the footer's text with `@softistx/mail-i18n`.
