---
'@softistx/mail-i18n': minor
---

`placeholder(name, fallback?)`: with a fallback text, the variable is optional at send time. The build records it per locale in the manifest's new `defaults` field (manifest format 2, written only when a template gave one; a build without any stays format 1) and counts the placeholders inside it as variables, and `rendererTypes()` writes a variable with a default in every locale as optional. `MANIFEST_FORMAT` is now 2 (#152).
