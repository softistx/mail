# Maizzle, and what this repository does not do

## Work with Maizzle, never around it

The first plan compiled templates into TypeScript and lost `maizzle serve`,
Maizzle's config and `v-if` on the way (see the plan). The rule since:

- **A consumer's project is a Maizzle project.** Whatever Maizzle does —
  serving, building, inlining, purging, plain text, its components — is used
  as Maizzle does it. A package adds to a project; it never replaces the
  project's commands or re-implements a Maizzle feature.
- **A package is a plugin: a partial config.** Maizzle has no plugin object
  and keeps one function per build event; `defineMailConfig` merges plugins
  with Maizzle's own rules and **chains** their hooks. A plugin that sets a
  hook directly on a config would silently drop another's.
- **Before building something, check that Maizzle does not already do it**,
  in its source (`@maizzle/framework/dist`) or with a probe, and say which.
- **The user's words beat an inherited plan.** When a plan drifts from what
  Steve asked for, stop and ask before building.

## What this repository replaces

`~/workspace/dev/nxgt-maizzle` is a private Maizzle 5 starter (Tailwind 3, a
verification and a password-reset template, HTML written per e-mail). **It is
replaced, not extended**: nothing is copied from it but what a template needs
to look right, and it is archived once this repository ships its first
release. Maizzle 6 is the version that builds with Tailwind 4.

## What it deliberately does not do

- **One HTML file per language, written by hand.** Rejected as too heavy. One
  template per e-mail; its text is **keys** into catalogues. Building one file
  per locale is the i18n plugin's job.
- **A template engine at run time.** No Handlebars, no MJML, no Maizzle in a
  consumer's server: the run time fills `{{ name }}` placeholders into built
  files, and nothing else.
- **Swallowing a translation failure.** The i18n API is shaped like
  `@nxgt/i18n` (`createTranslator(catalogues, getLanguage)`, `t(key, args)`,
  a language provider), but a missing key or a formatting failure **throws**
  — at build time, where `@nxgt/i18n` would answer the key and an e-mail
  would go out with `{link}` in it.

---
