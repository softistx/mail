# Rules of the skeleton

### Rules carried over from nxgt-janus, without discussion

- **Factoring across packages is forbidden** (one exception: the colour slots, `docs/agents/format-contracts.md`); a transport depends on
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
  whatever `typescript` is installed.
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
