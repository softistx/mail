---
'@softistx/mail-ui': minor
'@softistx/mail-presets': patch
---

Modern look, as `@softistx/material` draws it. `NxButton` takes material's four sizes (24, 32, 36 and 40px high, their weights and a radius of half the height), its tonal, outlined and link labels are `color-primary-text`, a filled one darkens on hover (`color-primary-hover`), and the link variant is underlined on hover only. `NxLink` has no underline at rest, a tinted hover and an `underline` prop to opt back in; `color-info` is now `#005bb4` (6.66:1 on the card) and `color-info-dark` defaults to `#54a2ff`. `NxCode` is 32px on a 40px line, the card has material's radius, border and shadow, and the body text is 16px. New `NxKindBadge` and `NxLayout`'s `kind` (`security`, `success`, `action`) put a round badge at the top of the card, with `color-kind-*` tokens and dark twins. `NxIconButton` stays round. `@softistx/mail-presets` rebuilds its samples with the new look.
