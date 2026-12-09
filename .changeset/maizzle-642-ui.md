---
"@softistx/mail-ui": patch
---

Build and test against `@maizzle/framework` 6.4.2. The components now mark what belongs to one version only with Maizzle's `<NotPlaintext>` and `<Plaintext>`, since 6.4 no longer reads the `data-maizzle-html-only` and `data-maizzle-plaintext-only` attributes, and the layout writes its preheader as the first line of the text part again. An en dash in a delta is written as `&ndash;`. The text part is unchanged.
