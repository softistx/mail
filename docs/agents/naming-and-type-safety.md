# Naming and type safety

## No `snake_case`, anywhere

Every key is `camelCase`: options, variables, theme tokens. Held by Biome's
`useNamingConvention`, as in `nxgt-janus`. **Catalogue keys are the
exception**: each dotted segment is `camelCase` or `kebab-case`
(`verify-email.link-expires`, not `verify_email.link_expires`) — `@softistx/mail-i18n`
checks it, since a catalogue key is data (a JSON property, or a quoted object
key), never a JS identifier `useNamingConvention` sees. Our convention for a
new key is `kebab-case`; `camelCase` stays accepted so a project migrates on
its own schedule. Error codes are data values, `SCREAMING_SNAKE`, and that is
not an exception. A provider's wire format (Resend's `reply_to`) is written
where it is sent, with a comment.

**File names are `kebab-case`**, Vue components included, and without the
prefix: mail-ui's `card-header.vue` is `<NxCardHeader>` in a template, because
`ui()` registers the folder under the prefix `Nx`. A project overrides it with
its own `components/nx-card-header.vue`: the project's folder has no prefix,
so its file carries the tag's whole name. One exception in mail-ui: a
component built on Maizzle's component of the same name keeps the prefix,
`nx-button.vue` and `nx-spacer.vue` — in `button.vue`, Vue reads `<Button>`
as the file itself, not Maizzle's, which is not importable by path. Held
by Biome's `useFilenamingConvention`. The Markdown files a tool looks for by
name (`README.md`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`) are the exception,
and Biome does not read them.

## Type safety is measured, not claimed

As in `nxgt-janus`: **every refusal has a `@ts-expect-error` case in
`test/types/`, and the count is in the README.** A count that goes down is a
visible regression. It also holds the calls that **must keep compiling** — a
refusal that refuses the correct call is a bug.

What a plugin's generated types refuse **in a template** is measured the same
way, by a `@vue-expect-error` in `test/fixture/types/refusals.vue`: it needs
the fixture's `.maizzle/`, so it lives in the fixture, and
`typecheck:templates` checks it with `vue-tsc` after `maizzle prepare`.

---
