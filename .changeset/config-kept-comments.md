---
'@softistx/mail-config': minor
---

`defineMailConfig` joins `css.purge.doNotRemoveHTMLCommentsWhoseOpeningTagContains` across the plugins and the project, as it joins `components.source`, so a plugin's kept comments (such as `@softistx/mail-ui`'s `nx:` markers) survive a project's own entries. A project's `css.purge: true` keeps them, and `css.purge: false` still turns the purge off.
