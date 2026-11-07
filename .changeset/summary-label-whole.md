---
'@softistx/mail-ui': patch
'@softistx/mail-presets': patch
---

Keep the label of a detail row whole at 360px. `NxSummaryData` set no `white-space` or `word-break` on its label cell, so `word-break: break-word` from `<body>` let a long value squeeze "Appareil" into "Apparei" / "l"; the label cell is now `nowrap` with `word-break: normal` (honoured by classic Outlook), and the value wraps instead. The `new-sign-in` and `sign-up-attempted` samples are rebuilt.
