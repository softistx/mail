---
'@softistx/mail-i18n': minor
---

New `has(key)` in templates: `true` when `key` is a key of the catalogues in the template's locale, `false` otherwise, and it never throws. A component that writes a line only when the project has translated it uses it instead of catching the failure `t` raises for an unknown key.
