---
'@softistx/mail': minor
---

The renderer reads manifest format 2 (`MANIFEST_FORMAT` is 2): a variable with a `defaults` entry may be left out of `render`'s variables and shows the default of the locale, filled with the other variables; a value passed replaces it, escaped in the HTML. Other missing variables still throw (#152).
