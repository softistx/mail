---
'@softistx/mail-ui': minor
---

`brand.color` accepts `BRAND_COLOR_AT_SEND` (a new export): the mail is built once with 26 reserved colour slots and a marker, and `recolor` of `@softistx/mail/brand-color` fills them at send time. A literal `brand.color` goes through the same slots, so `recolor(atSendBuild, A)` equals the build made with `A` byte for byte. Builds without a colour are unchanged. `@softistx/mail` becomes a dependency (#149).

Cosmetic changes to a build with a literal `brand.color` (and no slot token overridden in `theme`): `color-primary-dark` is lifted to 3:1 on the dark card and its tints are mixed from it over the dark background (a near-black brand no longer melts into the dark card); `paper` is reached at AA by the link too, and the dark link on the dark paper as well. Literal builds write `#ffffff` where they wrote `#fff` (the colours are filled after the minifier). `primary-text` and its dark twin are now pulled to AA on the card, the paper and the 15% tint, the dark link is lifted to 7:1 on the dark card when the grounds allow it, and the foreground is checked on the hover too.

A project that overrides a slot token in `theme` (or sets a ground that is not `#rrggbb`) still gets six tokens from the brand colour, now from the new maths (cosmetic): the button and its text, and the light and dark links, with the 7:1 dark lift (11:1 for a brand with no hue) and the `primary-text` AA pull. Such a build never throws on grounds that cannot reach AA; only `BRAND_COLOR_AT_SEND` refuses them, at build time and at send time.
