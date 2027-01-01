# CI and checks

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
