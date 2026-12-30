---
'@softistx/mail-i18n': patch
'@softistx/mail-presets': patch
---

Declaration files are now written by Bun, and declaration maps (`.d.ts.map`) no longer ship; the API does not change. Their relative imports carry a `.js` extension. `moduleResolution: "nodenext"` still fails on the `@softistx/i18n-vue` dependency (0.5.4), so keep `"bundler"` for these two packages.
