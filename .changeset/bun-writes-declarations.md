---
'@softistx/mail': patch
'@softistx/mail-bumail': patch
'@softistx/mail-config': patch
'@softistx/mail-resend': patch
'@softistx/mail-smtp': patch
'@softistx/mail-ui': patch
---

Declaration files are now written by Bun, and declaration maps (`.d.ts.map`) no longer ship; the API does not change. Their relative imports carry a `.js` extension, so the types also resolve under `moduleResolution: "nodenext"`.
