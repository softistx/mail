---
'@softistx/mail-i18n': minor
---

The package moved from `@nxgt/mail-i18n` (npm) to `@softistx/mail-i18n` on GitHub Packages, private. Nothing in the API changed (the renderer-types file an older build wrote, headed `@nxgt/mail-i18n`, is still recognised as the plugin's own): replace `@nxgt/mail-i18n` with `@softistx/mail-i18n` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`. `@nxgt/mail-i18n` gets no new version.
