---
'@softistx/mail': patch
'@softistx/mail-config': patch
'@softistx/mail-i18n': patch
'@softistx/mail-presets': patch
'@softistx/mail-resend': patch
'@softistx/mail-smtp': patch
'@softistx/mail-ui': patch
---

The packages are now public on npmjs. They install with a plain `bun add`, with no registry to configure and no token to export.

`@softistx/mail-i18n` now depends on `@softistx/i18n-vue` `^0.5.1`, the first version on npmjs (same code as 0.5.0), whose optional peers are intact, so no second `vue` is installed.
