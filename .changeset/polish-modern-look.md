---
"@softistx/mail-ui": minor
---

Polish the modern look after a design review. The fine print (`<NxTypography variant="caption">`) is 12px over an 18px line, no longer 10px over the body line, and keeps no bottom margin. The `security` `<NxAlert>`'s title reads at body size and regular weight, so it no longer outranks the e-mail's title. `<NxButton>` fills the card's width and centres its label below 480px (not a `link` variant, not in an `<NxButtonGroup>`). The `action` kind badge is a blue (`color-kind-action*`, with dark twins) that shows on the paper at phone width; each kind keeps its own glyph. The header's wordmark is set at 24px and, like a logo, aligned with the card's left edge instead of centred.
