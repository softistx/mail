---
'@softistx/mail-presets': minor
---

Every preset takes `preheader` as an optional variable at send time: `render('verify-email', { name, link, preheader: 'Valid for 10 minutes' })` replaces the hidden preheader line and the first paragraph of the text part; left out, the catalogue's `<preset>.preheader` stays the default. Needs `@softistx/mail-i18n` and `@softistx/mail` with the manifest format 2 (#152).
