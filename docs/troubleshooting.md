# Troubleshooting

Repository tooling, not a package: the packages' own pages are in their
`docs/` folders (see the [root README](../README.md)).

## `verify:artifacts`: `error: GET https://registry.npmjs.org/@softistx/… - 404`

`bun run verify:artifacts` packs every package, then installs the tarballs in
a throwaway directory the way a consumer would. The install prints this 404
(then "The install failed.") for `@softistx/i18n-vue`, which is still private
and is a runtime dependency of `@softistx/mail-i18n` (so also of mail-presets
and mail-ui). This repository's own `@softistx/mail*` packages are public; an
anonymous request for a private package answers 404, as for a name that does
not exist. Until `@softistx/i18n-vue` is public, an `NPM_SOFTISTX_READ_TOKEN`
with read access to it fixes the error.

The throwaway directory sits outside the repository, so it does not see the
repository's `bunfig.toml`. `scripts/verify-artifacts.ts` copies that file into
it, and the `@softistx` scope then reads with the token in
`NPM_SOFTISTX_READ_TOKEN`. A laptop can hide a missing token (a
`~/.bunfig.toml` of its own); CI cannot.

- **In CI**: the workflow sets `NPM_SOFTISTX_READ_TOKEN: ${{ secrets.NPM_TOKEN }}`
  at its top level. Check that `publish.yml` keeps that line.
- **Locally**: export the read token for the one command, never write it in a
  file:

```sh
NPM_SOFTISTX_READ_TOKEN=$(cat ~/.config/secrets/npm-sofistx-read-token) bun run verify:artifacts
```
