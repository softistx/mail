---
'@softistx/mail-ui': minor
'@softistx/mail-presets': patch
---

Header and footer. The header shows the logo at 32px (`brand.logo.height`, 1 to 32) or, without one, the brand's name as an 18px wordmark; `brand.logo.src` may now be one `{{ placeholder }}`. The footer holds the reason (`NxLayout`'s `reason`), "Sent by {brand}" (`sentBy`, on by default when the catalogues have the key) and, with the new `brand.supportUrl`, a "Need help? Contact us" link with its plain-text line. New `NxOptional` wraps a slot in `<!--nx:if x-->…<!--nx:end x-->` (or `nx:unless`) for a value only known at send time; `ui()` keeps those comments through the purge step, the manifest counts no variable for them, and the consumer resolves them. New messages `common.footer.sent-by`, `common.footer.help` and `common.footer.help-text` in `uiCatalogues`. The old 120px default logo width is gone: the image keeps its own width, so give `brand.logo.width` with `height` for classic Outlook. `@softistx/mail-ui` now lists `@softistx/mail-i18n` as an optional peer (the footer asks its `has`). `@softistx/mail-presets` rebuilds its samples.
