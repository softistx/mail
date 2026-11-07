---
"@softistx/mail-ui": patch
---

Keep the `<NxOptional>` markers on one line. The build's minify and prettify steps wrapped a long line at the space inside a marker (`<!--nx:end\nlogoUrl-->`), outside the documented grammar. `ui()` now writes each `nx:if`, `nx:unless` and `nx:end` marker back as `<!--nx:KIND NAME-->` after the transformers, whatever the project's formatting options.
