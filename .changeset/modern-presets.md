---
'@softistx/mail-presets': minor
'@softistx/mail-ui': minor
---

`@softistx/mail-ui`: `NxSummaryData`'s row lines are the neutral `border` colour, which flips in dark mode, instead of a tint of the primary colour, and `NxAlert` takes a `security` variant (the amber of the security kind badge, with a dark twin).

The presets adopt the modern look. Each sets its `kind` on `NxLayout` (security, success or action). The footer's reason is a `<name>.reason` message in the new `presetReasons` export (`en` and `fr`), opt in: list it beside `mails.catalogues`, and a preset reads it behind `has`, so a project that does not keeps the shared `common.footer.why` and a project with its own `de.json` keeps building (a new key in `presetCatalogues` would ask every other locale for it). The copy is tighter: titles of six words or fewer and a body of one or two short sentences, with no key renamed or removed, and the "if this was not you" calls to act kept. Security notices use an amber alert.
