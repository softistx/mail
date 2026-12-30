# AGENTS.md

`mail` cuts the boilerplate of a **Maizzle 6 project** of transactional
e-mails, and translates it. A developer keeps a normal Maizzle project — the
official starter: `emails/`, `public/`, `maizzle serve`, `maizzle build` — and
adds three packages: a base config (`@softistx/mail-config`), shared components and
theme (`@softistx/mail-ui`), and i18n (`@softistx/mail-i18n`). One template per
e-mail, its text as keys into ICU catalogues, built once per locale:

```ts
// maizzle.config.ts
export default defineMailConfig({
  plugins: [ui(), i18n({ locales: ['en', 'fr'], fallbackLocale: 'en' })],
});
```

At run time, `@softistx/mail` fills the values only known at send time into the
built files and hands the result to a transport:

```ts
const mails = createMailRenderer<MailEmails>({ dir: 'dist', getLanguage: () => user.locale }); // @softistx/mail/renderer
await mailer.send({ to, ...mails.render('verify-email', { name, link }) });
```

It is a **product for people outside this organisation**, like `nxgt-janus`,
and it is where `@nxgt/janus-mail` gets its templates from: janus is its first
consumer, not its audience.

Read this file, then [`docs/plan.md`](./docs/plan.md) — the work, in order,
and why it was rewritten on 2026-09-26 — then each package's own README.

---

## Work with Maizzle, never around it

The first plan compiled templates into TypeScript and lost `maizzle serve`,
Maizzle's config and `v-if` on the way (see the plan). The rule since:

- **A consumer's project is a Maizzle project.** Whatever Maizzle does —
  serving, building, inlining, purging, plain text, its components — is used
  as Maizzle does it. A package adds to a project; it never replaces the
  project's commands or re-implements a Maizzle feature.
- **A package is a plugin: a partial config.** Maizzle has no plugin object
  and keeps one function per build event; `defineMailConfig` merges plugins
  with Maizzle's own rules and **chains** their hooks. A plugin that sets a
  hook directly on a config would silently drop another's.
- **Before building something, check that Maizzle does not already do it**,
  in its source (`@maizzle/framework/dist`) or with a probe, and say which.
- **The user's words beat an inherited plan.** When a plan drifts from what
  Steve asked for, stop and ask before building.

## What this repository replaces

`~/workspace/dev/nxgt-maizzle` is a private Maizzle 5 starter (Tailwind 3, a
verification and a password-reset template, HTML written per e-mail). **It is
replaced, not extended**: nothing is copied from it but what a template needs
to look right, and it is archived once this repository ships its first
release. Maizzle 6 is the version that builds with Tailwind 4.

## What it deliberately does not do

- **One HTML file per language, written by hand.** Rejected as too heavy. One
  template per e-mail; its text is **keys** into catalogues. Building one file
  per locale is the i18n plugin's job.
- **A template engine at run time.** No Handlebars, no MJML, no Maizzle in a
  consumer's server: the run time fills `{{ name }}` placeholders into built
  files, and nothing else.
- **Swallowing a translation failure.** The i18n API is shaped like
  `@nxgt/i18n` (`createTranslator(catalogues, getLanguage)`, `t(key, args)`,
  a language provider), but a missing key or a formatting failure **throws**
  — at build time, where `@nxgt/i18n` would answer the key and an e-mail
  would go out with `{link}` in it.

---

## The inherited invariant

From `nxgt-janus/AGENTS.md`, and before it `nxgt-ory`:

> **An absence is `null`. A failure throws.**

What it means here:

- A transport that could not hand the message over **throws** — never answers
  `false`, never logs and returns.
- A catalogue that does not parse, a key missing in one locale, an argument
  one locale uses and another does not, a template calling an unknown key:
  **the build fails**, naming the template, the locale and the key.
- At send time, a missing variable, an unknown e-mail or locale **throws**.

A refusal at **wiring** time (a bad option passed to a factory or a plugin) is
a bare `TypeError`. A refusal at **call** time is a class with a `code`, the
codes a union of `SCREAMING_SNAKE` literals so a `switch` is exhaustive.
A **build failure** is a plain `Error` naming the locale, the template and the
key — nothing catches it but the person reading the build's output. So is a
refusal of `createTranslator`'s `t` (an unknown key or language, a message
that does not format), and of the renderer's `render` (an unknown e-mail or
locale, a missing or unknown variable): each is a mistake in the code or the
catalogues, never a condition a caller would `switch` on. An argument of the
wrong type at call time (variables that are not an object, a value that is
not text) is a `TypeError`, as at wiring. **`send` is the exception**: a message
field of the wrong type is a `MailRefused`, as every other refusal of the
message is, because a transport's caller handles one class for "this message
cannot go" and the conformance cases hold every transport to it. The one `render` refusal a caller
handles is a URL value it will not write: `MailRefused`, since the URL may
come from outside and sending it again unchanged fails again. Given the
build's `MailEmails`, the same mistakes but the URL's value are compile errors
first, for a literal name and variables written at the call; the run-time
checks stay, for every other call.

A message reports **a shape, never a value**: never a recipient address, never
a subject, never a link — a link in a verification e-mail is a credential.

---

## Escaping is the renderer's job, not the author's

- A value only known at send time is a **placeholder** in the built file
  (`placeholder('name')` writes `{{ name }}`). The renderer **HTML-escapes**
  it in `html` and leaves it as is in `text`.
- A placeholder that starts a URL attribute (`href`, `src`, `background`,
  `poster`, `action`) must be filled with an `http:`, `https:` or `mailto:`
  URL; anything else is refused at send time with `MailRefused`. The build
  records which placeholders sit there, in the manifest — not which
  attribute, so `mailto:` is accepted in a `src` too, where it runs nothing.
- The subject is a message like any other, translated, and stripped of line
  breaks — a header injection is a line break in a subject.
- `url.base` stays off for links: it would prefix a placeholder.

## The manifest is a contract across versions

A build is often made by one version and read by another: a package ships a
prebuilt `mails/` folder, and its consumer installs whatever `@softistx/mail` it
has. So, in every version:

- `mail-manifest.json` carries `formatVersion`, `MANIFEST_FORMAT` in both
  `@softistx/mail-i18n` (what it writes) and `@softistx/mail/renderer` (the newest it
  reads). The two constants are copies: change both.
- The format changes only when the manifest's shape does. A renderer reads
  **every** format up to its own — never drop an older reader — and a
  manifest without the field is format 1. From 0.5.1, a newer format than the
  renderer reads is refused at start-up, naming both numbers: the format is
  checked **before** any other field, since a new format may change any.
- 0.1.0 to 0.5.0 know no format: they read whatever passes their format-1
  checks. So a new format either changes a field those checks require
  (`locales`, `fallbackLocale`, `emails`, an entry's `variables`,
  `urlVariables`, `subject`, `files`), or the docs say its builds need a peer
  of at least the first renderer that reads it — never a silent misread.
- `packages/mail/test/built` is format 1 as written; a spec reads it without
  the field too. A new format adds its own fixture, and the old ones stay.
- A new format is a **minor** of both `@softistx/mail` and `@softistx/mail-i18n`:
  nothing existing breaks.

## The colour slots are a contract across versions

A mail built with `brand.color: BRAND_COLOR_AT_SEND` (mail-ui) is coloured
later by `recolor` (`@softistx/mail/brand-color`), often by another version
than the one that built it. So:

- **26 slots**, in `BRAND_COLOR_TOKENS`, each a reserved colour `#f10d10` to
  `#f10d29` (`colorSlots()`): 7 characters, so no CSS step shortens, renames
  or mixes it, and a fill keeps the line length. The marker
  `<!--nx:brand-colors 1 <background> <card> <backgroundDark> <cardDark>-->`
  sits once before `</head>` and records the grounds the colours are reached on.
- **A slot is a leaf.** No token of `theme.css` may be derived (`color-mix`,
  `var()`) from a slot token; the leak spec in mail-ui builds with a second
  family of sentinels (`#e20c`) and fails if a page differs. A comment in
  `theme.css` says so.
- **A literal `brand.color` goes through the same slots**, filled by the
  build, so `recolor(atSend, A)` equals the literal build with `A` byte for
  byte. Change the maths in `brand-color/derive.ts` and both change together.
- **The format changes when the slots do** (a new, dropped or reordered
  slot, or a new marker field): a new format is a minor of `@softistx/mail`
  and `@softistx/mail-ui`; `recolor` reads **every** older format — never drop
  one — and refuses a newer one, naming both numbers. `COLOR_MARKER_FORMAT`
  is the newest it reads. `#f10d` is reserved: `ui()` refuses a theme value in
  it.
- **The one exception to "factoring across packages is forbidden"**
  (owner, 2026-11-07): `@softistx/mail-ui` depends on `@softistx/mail` for
  `./brand-color`, because the build and the send must run the same colour
  maths, and a copy in each would drift. `./brand-color` has no dependency and
  no Node built-in (`nxgt.noNodeBuiltins`), so mail-ui's build-time package
  adds nothing heavy. The only dependency from a package on another is this
  one.

## Versioning, since 1.0

Every package is `1.x`, and follows the policies of
[`docs/plan-1.0.md`](./docs/plan-1.0.md):

- **A breaking change is a major**, as its table defines one per package. A
  cosmetic change to rendered HTML (spacing, colour) is a minor.
- **A renamed export keeps its old name as a `@deprecated` alias until the
  next major**, and its doc comment says so.
- **`@softistx/mail-presets` peers `@softistx/mail` for one reason**: to gate the
  manifest-format floor (its builds are format 2, which a renderer before 1.5.0
  does not read). It imports nothing from it.
- **Internal peers are `workspace:^`**, published as `^1.0.0`, and move to
  the next major together, in one release.
- **TypeScript peer**: `^6.0.3 || ^7.0.0` for `@softistx/mail`, `-smtp`, `-resend` and `-config`. The Vue template packages (`-i18n`, `-ui`, `-presets`) stay `^6.0.3` until vue-tsc supports TypeScript 7: vue-tsc 3.3.11, 3.3.13 (TypeScript 7.0.2) and 3.4.5 (last tried 2026-12-30, TypeScript 7.1.2) all fail `bun run typecheck:templates` with `Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './lib/tsc' is not defined by "exports"` (`resolveTscPath` in `vue-tsc/index.js`). Retry on the next vue-tsc release.
- **`@softistx/mail-ui` pins vue-tsc exactly** (`3.4.4`): 3.3.14 failed `typecheck:templates` with TS7006 on `emails/details.vue` (softistx/mail#181); 3.4.0 passed (2026-12-05), and 3.4.4 passes (2026-12-22).
- **Each README names its Node floor**, next to its peers; there is no
  `engines` field. `@softistx/mail`, `-smtp`, `-resend` and `-bumail` run on Node `>=20`;
  the four build-time packages run wherever `maizzle build` does — Node
  `^22.22.3`, `^24.15.0` or `>=26`, the range Maizzle 6's own dependencies
  (`postcss-merge-longhand`) require. CI checks both floors.

## No `snake_case`, anywhere

Every key is `camelCase`: options, variables, theme tokens. Held by Biome's
`useNamingConvention`, as in `nxgt-janus`. **Catalogue keys are the
exception**: each dotted segment is `camelCase` or `kebab-case`
(`verify-email.link-expires`, not `verify_email.link_expires`) — `@softistx/mail-i18n`
checks it, since a catalogue key is data (a JSON property, or a quoted object
key), never a JS identifier `useNamingConvention` sees. Our convention for a
new key is `kebab-case`; `camelCase` stays accepted so a project migrates on
its own schedule. Error codes are data values, `SCREAMING_SNAKE`, and that is
not an exception. A provider's wire format (Resend's `reply_to`) is written
where it is sent, with a comment.

**File names are `kebab-case`**, Vue components included, and without the
prefix: mail-ui's `card-header.vue` is `<NxCardHeader>` in a template, because
`ui()` registers the folder under the prefix `Nx`. A project overrides it with
its own `components/nx-card-header.vue`: the project's folder has no prefix,
so its file carries the tag's whole name. One exception in mail-ui: a
component built on Maizzle's component of the same name keeps the prefix,
`nx-button.vue` and `nx-spacer.vue` — in `button.vue`, Vue reads `<Button>`
as the file itself, not Maizzle's, which is not importable by path. Held
by Biome's `useFilenamingConvention`. The Markdown files a tool looks for by
name (`README.md`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`) are the exception,
and Biome does not read them.

## Type safety is measured, not claimed

As in `nxgt-janus`: **every refusal has a `@ts-expect-error` case in
`test/types/`, and the count is in the README.** A count that goes down is a
visible regression. It also holds the calls that **must keep compiling** — a
refusal that refuses the correct call is a bug.

What a plugin's generated types refuse **in a template** is measured the same
way, by a `@vue-expect-error` in `test/fixture/types/refusals.vue`: it needs
the fixture's `.maizzle/`, so it lives in the fixture, and
`typecheck:templates` checks it with `vue-tsc` after `maizzle prepare`.

---

## Layout

A monorepo of small packages, each publishable on its own. See
[`docs/plan.md`](./docs/plan.md) for what each one holds and in which order
they are built.

| Package | Runs | Holds |
| --- | --- | --- |
| `@softistx/mail` | at run time | The `Mailer` port, the errors, locale selection, a memory mailer, `./conformance` for transports, `./renderer`, which fills built files, and `./brand-color`, which colours a mail built for a colour chosen at send time (`recolor`) and holds the colour maths mail-ui's build shares. **No dependency**; only `./renderer` (`node:fs`) and `./unsubscribe-token` (`node:crypto`) import a Node built-in; `.`, `./conformance`, `./telemetry` and `./brand-color` are held by `nxgt.noNodeBuiltins` |
| `@softistx/mail-config` | in the Maizzle project | `defineMailConfig`: the base config, and the plugins merged with their hooks chained |
| `@softistx/mail-i18n` | in the Maizzle project | The i18n plugin: ICU catalogues, `t()` in templates, one output per locale, the manifest; `createTranslator` |
| `@softistx/mail-ui` | in the Maizzle project | The `Nx*` components in the style of `@nxgt/material-vue`, its theme, the shared messages |
| `@softistx/mail-presets` | in the Maizzle project | Seventeen ready e-mails (templates and `en`/`fr` messages) for `i18n({ templates, catalogues })`, and their built HTML as samples |
| `@softistx/mail-smtp`, `@softistx/mail-resend`, `@softistx/mail-bumail`, … | at run time | One transport each, implementing the port, passing the conformance suite |

`@nxgt/janus-mail` lives in `nxgt-janus`: a Maizzle project built with these
packages.

**`examples/starter`** is the official Maizzle starter with the packages wired
as their READMEs say — a workspace, private, never published, depending on
them as `workspace:*`. CI builds it (its `generated/mail.ts` is written by
the build and git-ignored), renders it in both locales (`send.ts`) and serves
it. A README snippet that changes changes the starter with it. It has no
`postinstall`: in this repository `bun install` runs before the packages are
built, so the root's `postinstall` runs its `maizzle prepare` and `maizzle
build` once they are. Generated code under `generated/` or `.maizzle/` is
never committed.

**`packages/mail-ui/theme.css` is generated and committed**: the sources are
`theme/*.css` (`tokens`, `dark`, `ogsc`), joined by `bun run theme` in the
package. It stays in git because `themeCss` reads it in the workspace before
any build; the build does not rewrite it, so `src/theme-sources.spec.ts` can
fail on a stale copy. Edit the sources, never `theme.css`.

**A project overrides by name.** Its `components/nx-button.vue` replaces the
package's `<NxButton>`; its `locales/en.json` overrides a shared message key
by key; a later plugin overrides an earlier one's config key. The packages'
components carry the `Nx` prefix, so Maizzle's own (`<Button>`) stay
available and are never shadowed.

A component is Vue code run at build time, once per locale. A value only
known at send time is a placeholder string there: a component passes it
through untouched, and never branches or computes on it
(`v-if="link.startsWith('https:')"` would be decided on `{{ link }}`).

**The Claude Code plugin is `plugins/mail`**: the `use-mail` skill, its
generated `references/packages.md` and the `mail-upgrade-assistant` agent. It
points at the README and `docs/` the packages ship and copies none of them, and
has no `version`. After a change to a package's `exports`, peers, description
or `docs/`, run `bun run plugins:index`; `scripts/plugin-index.spec.ts` fails
on a stale index. A new public surface that changes which package to pick also
changes the skill, in the same pull request. `softistx/plugins` is the
catalogue that lists it.

### Rules carried over from nxgt-janus, without discussion

- **Factoring across packages is forbidden** (one exception: the colour slots, above); a transport depends on
  `@softistx/mail` as a **required peer** and **defines no error class** — it
  throws the peer's, so `instanceof` holds. The one-class-per-entry-point scan
  in `scripts/verify-artifacts.ts` guards it, from the first commit.
- The repository skeleton (`build.ts`, `scripts/verify-artifacts.ts`,
  `scripts/check-changesets.ts`, `scripts/check-nxgt-versions.ts`, the
  workflows other than the publish ones, the tsconfigs,
  `biome.json`) is **copied from nxgt-janus, never shared** — the fifth copy.
  Change the copies together when the reason holds for all of them.
- **Generated code lives in a `generated/` folder**, never beside the sources
  with a `.generated.ts` or `.gen.ts` suffix (Steve's preference). Files a
  plugin writes for Maizzle (the i18n wrappers) go under `.maizzle/`, which
  the starter already ignores.
- **Imports carry no extension in the sources.** The declarations do: they come
  from the same `Bun.build` as the JavaScript, with `dts: true`, one `.d.ts`
  per source file the entry points reach, type checked first and each relative
  import written with its `.js`, so a consumer resolves them under `bundler`
  and `nodenext` alike. `build.ts` fails on a relative import without its
  extension and removes the experimental `.aot.ts` files `dts` also writes;
  `verify:artifacts` refuses a tarball holding one. No declaration maps. The
  type check and the emit are Bun's embedded TypeScript (6.0.3 in Bun 1.5.0),
  whatever `typescript` is installed. `mail-i18n` and `mail-presets` are the
  exception under `nodenext`: `@softistx/i18n-vue` 0.5.4, which they depend on,
  still ships extensionless declarations.
- **Every package is public on npmjs and nowhere else** (npmjs only: owner,
  2026-11-19; public access since #171's reversal): `publishConfig` is `{ "registry":
  "https://registry.npmjs.org", "access": "public" }`, held by
  `verify:artifacts` (`accessProblems`). Never `"private":
  true` in a manifest, not even for a package that is not ready (a private
  manifest fails `verify:artifacts` too); `changeset:private` refuses a
  changeset that names an unknown package. Never published to npm.softistx.com
  or GitHub Packages, and never to two registries (dual publishing once gave
  one version different bytes per registry). There is no `.npmrc`:
  `bunfig.toml` reads the `@softistx` scope from npmjs, with the read-only
  token in `NPM_SOFTISTX_READ_TOKEN` when it is set (this repository's packages
  are public; the token is still needed for the private `@softistx/i18n-vue`,
  a dependency of mail-i18n, mail-presets and mail-ui, until it goes public), and
  there is no publish token on the laptop, so publishing is for CI.
- **`publish.yml` is the one workflow that publishes**, with the org secret
  `NPM_TOKEN` (no `environment`, no repository secret), on `push: tags` (`v*`,
  `**@*`), `release: published` and `workflow_dispatch`, with concurrency group
  `publish-<sha>`. It refuses a commit that is not an ancestor of `develop`,
  builds, runs `verify:artifacts`, then `scripts/publish.ts`. Its
  `save-cache: 'false'` on every `setup` use stops the cache post-save from
  hanging. `release.yml` only opens the Version PR (`chore: version
  packages`); merging it publishes nothing. A release: merge the Version PR,
  then from an up-to-date `develop` run `bunx changeset tag && git push
  --follow-tags` (or `gh release create <pkg>@<ver> --verify-tag`); a tag
  pushed by `GITHUB_TOKEN` triggers nothing. Push the tags in small groups
  (GitHub fires nothing when more than 3 tags are pushed at once). Its
  `close-issues` job closes the issues the published versions fixed.
- **`bun publish`, not `changeset publish`.** `scripts/publish.ts` (with
  `scripts/publish/*`) packs each package once, publishes that tarball in
  dependency order, and skips a version already on npmjs (`isPublished`: a 404
  means not published, any other failure throws). An E409 "previously staged"
  counts as published. After a publish the tarball's sha512 is compared with
  npmjs's `dist.integrity` (a difference warns). Each publish gets a throwaway
  bunfig that reads `$NPM_TOKEN`; nothing is written to `~/.npmrc`.
  `PUBLISH_DRY_RUN=1` adds `--dry-run`. It writes `published` and
  `published-packages` to `$GITHUB_OUTPUT`. After a first publish, check each
  version with `npm view <name> version --registry https://registry.npmjs.org`.
  Before a package's first publish, `npm pack --dry-run` must show no
  secret, no private app name and no licensed asset.
- The packages were `@nxgt/mail*` on npm until 2026-11-05; `@nxgt/i18n-vue`
  moved too (`@softistx/i18n-vue`, from nxgt-core).
- **The root `overrides.vue` pin** keeps one vue (the declaration build fails
  on two). It dates from when GitHub Packages dropped `peerDependenciesMeta`
  and bun read the optional peers of `@softistx/i18n-vue` as required; remove
  it once the lockfile no longer needs it.
- **A subpath that says it runs anywhere lists itself under
  `nxgt.noNodeBuiltins`** in its package's `package.json`: `@softistx/mail`'s
  `.` and `./conformance`, `@softistx/mail-resend`'s `.`, `@softistx/mail-bumail`'s `.` and `./webhooks`. `verify:artifacts`
  follows each one's imports through the installed tarball, shared chunks
  included, and fails on a built-in (`node:*`, a bare `fs`, `bun:*`). Node and
  Bun load such an import, so nothing else notices it; an edge runtime
  refuses it. A dependency's own imports are not followed.
- `*.spec.ts` colocated in `src/`; `test/` holds helpers; `test/types/` is
  typechecked and never run.
- Settle an expected rejection where it is created, with `.then(ok, ko)`.
- `develop` is the base branch; merge commits only; a changeset for every
  change a consumer can see, docs included.

### Local to this copy of the skeleton

`biome.json` differs from the nxgt-janus copy where this repository has what
janus has not — Vue templates, Tailwind, generated files and built samples.
Carry each difference over when janus gets the same thing (`@nxgt/janus-mail`):

- **Biome parses the Vue templates** (`html.experimentalFullSupportEnabled`).
  Without it, Biome 2.5's language server re-parses a `.vue` file with no
  `<script>` as JavaScript from the first edit on, and an editor fills with
  `parse` errors on `{{ t('…') }}` that `biome check` never shows. A rule
  that cannot see a slot's content is silenced on its element, with the
  reason.
- `noUnusedVariables` and `noUnusedImports` are off for `.vue`: what the
  template uses, the script-only rules do not see.
- `useFilenamingConvention` in `kebab-case`: janus names its files the same
  way, without the rule.
- `css.parser.tailwindDirectives` for `theme.css`, and `generated/` and
  `samples/` left out of `files.includes`.

`scripts/verify-artifacts.ts` differs from the nxgt-janus copy by the
`nxgt.noNodeBuiltins` step (`builtinImports`, `importTarget`,
`noNodeBuiltinProblems` and its place in `main`): no janus package says it
runs on an edge runtime. Carry it over the day one does, and keep it when
syncing the copies. It also runs the import probe a second time under Node
(`probe-node.mjs`, the JavaScript subpaths only; a `.css` one is read by
Tailwind, not imported), which CI pins to Node 20 with `setup-node`, the
run-time packages' floor. Without a `node` on PATH that step is
skipped locally and fails in CI.

`scripts/check-nxgt-versions.ts` (and its `nxgt-versions` workflow, weekly)
differs by reading `dependencies` as well as `devDependencies`: here the one
package from outside, `@softistx/i18n-vue`, is a runtime dependency of
`@softistx/mail-i18n`, which every consumer installs by range. Bumping it is a
patch of `@softistx/mail-i18n`, with `bun.lock`.

`scripts/publish.ts`, `scripts/publish/*` and `.github/workflows/publish.yml`
are copies of nxgt-core's (see "Copied from elsewhere"), differing by:

- `scripts/publish/docs.ts` (`pinDocs`, `pinPackageDocs`) and its call in
  `package.ts`, which pin the docs' picture URLs to the release tag: those
  packages' READMEs show no picture.
- `publish.ts` exports `readPackages(root)`.
- `publish.ts` re-exports `DEVELOP_FILES`, `pinDocs` and `pinPackageDocs`.
- `scripts/publish/tarball.spec.ts:78` carries a `biome-ignore`, which this
  repository's stricter `biome.json` needs.

### Copied from elsewhere

| Files | Canonical source | Notes |
| --- | --- | --- |
| `scripts/publish.ts`, `scripts/publish/*` and `.github/workflows/publish.yml` | nxgt-core; nxgt-http holds the same | Copies; change nxgt-core's first, then every copy. Differences are listed in "Local to this copy of the skeleton". |
| `scripts/close-released-issues.ts`, `-lib.ts`, `-git.ts` and `.spec.ts` | `plugins/nxgt-issues/scripts/release/` in the plugins repository; nxgt-core and nxgt-janus hold the same four | Byte-for-byte copies; change the canonical file first, then every copy. Run by the `close-issues` job of `publish.yml` after a publish. There is no copy spec here (the plugin is not in this repository, as in nxgt-janus): compare by hand with `cmp` against nxgt-core's. `biome.json` has an override for them (`useNamingConvention`, `useLiteralKeys` off) and `scripts/tsconfig.json` sets `noImplicitAny`, which the base config turns off. |

**One word per idea.** The words are defined once, in a `docs/vocabulary.md`
the first package writes: *e-mail* (not "mail" in prose, not "email"),
*template*, *catalogue*, *message*, *locale*, *plugin*, *placeholder*,
*manifest*, *transport*. A new idea gets a row there before it gets a second name.

## Verifying

```sh
bun install          # postinstall: bun run editor — the build, then maizzle prepare in
                     # the fixtures of mail-i18n, mail-ui and mail-presets and in
                     # examples/starter, so an editor
                     # knows t and brand in templates; a package that does not build
                     # only warns, and CI skips it (scripts/postinstall.ts)
bun run check        # biome, and the naming conventions that hold the casing rules
bun run build        # before typecheck: a package reaches its siblings, and its
                     # templates reach the package itself, through dist/
bun run typecheck    # includes test/types/, the fixtures' templates and the starter,
                     # the type-safety measurement
bun run test
bun run verify:artifacts   # on the tarball actually packed; its throwaway install copies
                     # bunfig.toml (a 404 on a still-private
                     # @softistx/… dependency means NPM_SOFTISTX_READ_TOKEN is
                     # unset: docs/troubleshooting.md)
bun run changeset:private  # no changeset names a private or unknown package
```

### CI: one light job per pull request

`.github/workflows/ci.yml` is ONE job (owner's rule of 2026-11-05, "CI stays
light"), on `pull_request` only (and `workflow_dispatch`, which `release.yml`
uses for the Version pull request, whose base falls back to `develop`):
Biome, the changesets check, `bun run build` (every package, about 2 s),
`scripts/affected.ts` for type checking and tests, `verify:artifacts` under
Node 20 when a package is selected, and the starter (build, render, serve
under Node 22.22.3) when `examples/starter` or a package it needs is selected.
`scripts/affected.ts --since=origin/<base>` selects the members that hold a
changed file plus those that depend on them, transitively; docs, changesets and
notes select nothing, and any other file outside `packages/` and `examples/`
selects everything. Measured on the laptop: build 2 s, type checking 13 s,
tests 68 s, `verify:artifacts` 15 s; the vps runner takes about 2.5 times
that. A step that needs files only a selection produces is guarded by
`steps.affected.outputs.packages != '0'`.

`.github/workflows/nightly.yml` runs the whole workspace every night on
`develop` and on demand (`full`, plus `alert`, which opens and closes one
"Nightly run failed" issue). `full` runs with the lockfile and **saves Bun's
install cache** where pull requests read it: it replaces the `push` run on
`develop`, which existed only to write caches. This repository has no newest-
peers or floors matrix; one added later is a job of its own that sets
`save-cache: 'false'` on `.github/actions/setup` and never saves. `publish.yml` runs
`verify:artifacts` before it publishes (timeout 60 minutes).

**`bun check --no-script` is the typecheck** (Bun 1.5.0), in every `typecheck`
script and in CI. Bun 1.4.3 reported a TS2883 in `packages/mail-presets` that tsc
did not; with Bun 1.5.0 (measured 2026-12-30) both report 0 errors in the eight
packages, `scripts/` and `examples/starter`, and the same error when one is
planted. Traps:
- The root has a `check` script (biome), which shadows the built-in from anywhere
  inside the repository: always pass `--no-script`.
- `bun check` uses Bun's own bundled TypeScript, not the repository's
  `typescript` devDependency: a check against the TypeScript 7 peer must run
  `tsc`.
- `bun check` has no emit: the declarations come from `Bun.build` in
  `build.ts`, and vue-tsc stays for the templates.
- Piped output is `file(line,col): error TSxxxx` lines plus a summary; add
  `--all` to avoid grouping identical errors above 50.

**`bun run lint` also refuses a promise nobody awaits** (`lint:promises`, the rule
`no-floating-promises`; `test/types/` is left out, its calls are never run).
Since Bun 1.5 `.resolves`, `.rejects` and an async `toThrow()` return a promise:
without `await` the assertion can fail after its test has passed. Await it;
`void` only for a call meant to run on its own.

`bun run previews` builds the packages, rewrites mail-presets' `samples/`, then
rewrites the PNGs the READMEs show (`mail-presets/previews/`,
`mail-ui/previews/`) with a headless Chromium and ImageMagick 7. Run it after
changing how an e-mail looks, and commit the images; CI never compares them,
since fonts differ between machines. They are not in any package's `files`:
the READMEs load them from GitHub.

Without a Linux machine at hand, the `previews` workflow (Actions tab, run by
hand only) runs `bun run previews` on `ubuntu-latest` and uploads
`packages/*/previews` as the `previews` artifact; it pushes and opens nothing.
Download it and commit the images yourself.

`bun run send-samples` is a private, unpublished root script: it sends every
preset and mail-ui showcase fixture, in a fresh build, to one address, for a
real Gmail, Outlook or Apple Mail check — nothing a screenshot or a test can
stand in for. **Checking those real clients is Steve's own job**; this script
is how he does it. An agent runs it only with `--dry-run`, never against a
real transport.

**A picture's URL points at `develop`, never at a tag written by hand**:
`https://raw.githubusercontent.com/softistx/mail/refs/heads/develop/packages/…`,
in a README and in `docs/`. GitHub then shows the latest pictures, and
`scripts/publish.ts` pins every such URL to the release tag
(`@softistx/mail-ui@0.2.0`, the tag `publish.yml` runs from) in the
package's README and `docs/` just before `bun publish`, then puts the files
back: the npm page shows the pictures of the version it describes. A spec in
`scripts/publish.spec.ts` fails on a tag pinned by hand.

`mail-ui`'s and `mail-presets`' `tsconfig.json` also include their fixture's
`test/fixture/.maizzle/*.d.ts`, for the editor only, so their own templates and
components see `t` and `brand` while you edit them; the measurement is the
fixture's own `tsconfig.json`, which `typecheck:templates` uses. An editor
reads the packages through `dist/` and the templates through those generated
files: after changing a package's `src/` or a catalogue, run `bun run editor`
(or `bun run build` and `bun run typecheck`) to refresh them.
