---
"@softistx/mail-config": patch
---

Build and test against `@maizzle/framework` 6.4.2, which writes a blank line around every block of a text part: `tidyPlaintext` drops the ones after a row, a cell or a list item, so a table row is still one line (`Device {{ device }}`). A link whose text is its address now follows its sentence on one line, since Maizzle 6.4 joins source lines before the text part is written.
