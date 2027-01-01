# Contracts across versions

## The manifest is a contract across versions

A build is often made by one version and read by another: a package ships a
prebuilt `mails/` folder, and its consumer installs whatever `@softistx/mail` it
has. So, in every version:

- `mail-manifest.json` carries `formatVersion`, `MANIFEST_FORMAT` in both
  `@softistx/mail-i18n` (what it writes) and `@softistx/mail/renderer` (the newest it
  reads). The two constants are copies: change both.
- The format changes only when the manifest's shape does. A renderer reads
  **every** format up to its own — never drop an older reader — and a
  manifest without the field is format 1. From 0.5.1, a newer format than the
  renderer reads is refused at start-up, naming both numbers: the format is
  checked **before** any other field, since a new format may change any.
- 0.1.0 to 0.5.0 know no format: they read whatever passes their format-1
  checks. So a new format either changes a field those checks require
  (`locales`, `fallbackLocale`, `emails`, an entry's `variables`,
  `urlVariables`, `subject`, `files`), or the docs say its builds need a peer
  of at least the first renderer that reads it — never a silent misread.
- `packages/mail/test/built` is format 1 as written; a spec reads it without
  the field too. A new format adds its own fixture, and the old ones stay.
- A new format is a **minor** of both `@softistx/mail` and `@softistx/mail-i18n`:
  nothing existing breaks.

## The colour slots are a contract across versions

A mail built with `brand.color: BRAND_COLOR_AT_SEND` (mail-ui) is coloured
later by `recolor` (`@softistx/mail/brand-color`), often by another version
than the one that built it. So:

- **26 slots**, in `BRAND_COLOR_TOKENS`, each a reserved colour `#f10d10` to
  `#f10d29` (`colorSlots()`): 7 characters, so no CSS step shortens, renames
  or mixes it, and a fill keeps the line length. The marker
  `<!--nx:brand-colors 1 <background> <card> <backgroundDark> <cardDark>-->`
  sits once before `</head>` and records the grounds the colours are reached on.
- **A slot is a leaf.** No token of `theme.css` may be derived (`color-mix`,
  `var()`) from a slot token; the leak spec in mail-ui builds with a second
  family of sentinels (`#e20c`) and fails if a page differs. A comment in
  `theme.css` says so.
- **A literal `brand.color` goes through the same slots**, filled by the
  build, so `recolor(atSend, A)` equals the literal build with `A` byte for
  byte. Change the maths in `brand-color/derive.ts` and both change together.
- **The format changes when the slots do** (a new, dropped or reordered
  slot, or a new marker field): a new format is a minor of `@softistx/mail`
  and `@softistx/mail-ui`; `recolor` reads **every** older format — never drop
  one — and refuses a newer one, naming both numbers. `COLOR_MARKER_FORMAT`
  is the newest it reads. `#f10d` is reserved: `ui()` refuses a theme value in
  it.
- **The one exception to "factoring across packages is forbidden"**
  (owner, 2026-11-07): `@softistx/mail-ui` depends on `@softistx/mail` for
  `./brand-color`, because the build and the send must run the same colour
  maths, and a copy in each would drift. `./brand-color` has no dependency and
  no Node built-in (`nxgt.noNodeBuiltins`), so mail-ui's build-time package
  adds nothing heavy. The only dependency from a package on another is this
  one.
