---
'@softistx/mail-presets': minor
---

Polish the modern mails (#146): the rendered HTML changes (a cosmetic minor, as `docs/plan-1.0.md` counts it). The expiry line is a muted caption right under the action, the sign-up-attempted button reads "Reset my password" / "Réinitialiser mon mot de passe", and, with the new opt-in `presetLeadIns` catalogues, the one-line security callout opens with a bold lead-in ("Not you?" / "Pas vous ?"). Without `presetLeadIns` the callout keeps the one sentence `presets.not-you`, so no project's catalogue check changes. Needs `@softistx/mail-ui` with `NxAlert`'s `lead` (the peer range follows its release).
