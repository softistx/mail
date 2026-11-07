---
'@softistx/mail-ui': minor
---

`<NxAlert>` takes a `lead` prop: a short bold opening set in the same line as a one-line `description` ("Not you?"), so the callout is not a bold block (#146).

`brand.color` is a new optional field (`#rrggbb`): the button takes it as its ground, with white or near-black text at AA, and the inline links take it too (nudged to AA on the card, in light and dark) instead of the info blue, through the new `color-link` and `color-link-dark` tokens. Without it the neutral button and blue links stay.
