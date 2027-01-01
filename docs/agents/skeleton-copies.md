# Copied and local files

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
