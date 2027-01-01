# Layout

## Layout

A monorepo of small packages, each publishable on its own. See
[`docs/plan.md`](../.././docs/plan.md) for what each one holds and in which order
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
