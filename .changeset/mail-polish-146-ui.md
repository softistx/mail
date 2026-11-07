---
'@softistx/mail-ui': minor
---

`<NxAlert>` takes a `lead` prop: a short bold opening set in the same line as a one-line `description` ("Not you?"), so the callout is not a bold block (#146).

`brand.color` is a new optional field (`#rrggbb`): the button takes it as its ground, with white or near-black text at AA, and the inline links take it too (nudged to AA on the card, in light and dark) instead of the info blue, through the new `color-link` and `color-link-dark` tokens. Without it the neutral button and blue links stay.

The default dark pair of `muted` is now `color-muted-dark: #1e293b` and `color-muted-foreground-dark: #cbd5e1`, so the sign-in code's box is a step above the dark card with light digits (it was a near-white slab with grey digits); `color-muted-foreground` is `#5f718a` (4.62:1 on the page, was 4.42:1), so the footer's small links reach AA. The link's light shade is reached against the page, not only the card. A default token value change, a minor.

A project that set only `color-muted` used to get that colour in dark mode too; it now gets `#1e293b` there, and must also set `color-muted-dark` (and `color-muted-foreground-dark`) to keep the old look.
