---
'@softistx/mail-presets': minor
---

Every preset takes `preheader` as an optional variable at send time: `render('verify-email', { name, link, preheader: 'Valid for 10 minutes' })` replaces the hidden preheader line and the first paragraph of the text part; left out, the catalogue's `<preset>.preheader` stays the default. `@softistx/mail` becomes a peer, since the first version that reads manifest format 2 (1.5.0) is needed; the placeholders a default holds (`organization`, `invitee`) stay required (#152).
