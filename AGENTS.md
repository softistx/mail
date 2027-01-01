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


## You touch X, read

| You touch | Read |
| --- | --- |
| what a package does to a Maizzle project, or a new feature | `docs/agents/maizzle-and-scope.md` |
| a transport, an error, an absent value, a placeholder or a URL | `docs/agents/errors-and-escaping.md` |
| `mail-manifest.json`, `brand.color`, `recolor` or `theme/*.css` | `docs/agents/format-contracts.md` |
| an export, a peer range, a Node floor or a TypeScript version | `docs/agents/versioning.md` |
| a key, a file name, or a refusal in the types | `docs/agents/naming-and-type-safety.md` |
| a package's contents, `examples/starter`, generated files or `plugins/mail` | `docs/agents/layout.md` |
| `build.ts`, declarations, a manifest, a changeset, a publish or a spec's place | `docs/agents/skeleton-rules.md` |
| `biome.json`, `scripts/`, a workflow or another file copied between repositories | `docs/agents/skeleton-copies.md` |
| CI, the nightly run, type checking, lint or the previews | `docs/agents/ci.md` |

## Traps

- A consumer's project is a Maizzle project: a package adds to it, as a plugin.
- An absence is `null`; a failure throws. A message reports a shape, never a value.
- The manifest format and the colour slots are contracts across versions: read every older format.
- A change a consumer can see needs a changeset; publishing runs in `publish.yml` only.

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

