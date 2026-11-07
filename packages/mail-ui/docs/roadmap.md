# Roadmap

Where `@softistx/mail-ui` is heading. A direction, not a commitment: there are
no dates here, and the version something shipped in is the only number.

## Now

Nothing yet.

## Next

Nothing yet.

## Later

Nothing yet. A request is welcome as an
[issue](https://github.com/softistx/nxgt-mail/issues).

## Not planned

- **Icon fonts** — a mail client loads no icon font. An icon is an image by
  absolute URL or a character, passed through the `icon` slot of the
  components that have one.
- **Transparent colours, blurs and gradients** — a mail client drops an
  alpha, so a tint is flattened to a plain colour; `NxHero` comes without
  its blur or gradient for the same reason.
- **A dependency on `@nxgt/material-vue`** — the components follow its names,
  props and tokens, but are written for e-mail, with tables and inlined
  styles; nothing of material-vue is installed or imported.
- **Interactive components** — menus, dialogs, tabs, form fields: an e-mail
  runs no script, so only the components that make sense on a page that is
  read, not used, are mirrored.
- **`NxKbdShortcut`** — material-vue writes `⌘` or `Ctrl` by the reader's
  platform, which an e-mail cannot know when it is built: write each key with
  `NxKbd`.
- **A selectable `NxActionCard`, and hover or focus rings** — an e-mail runs
  no script and has no focus: an action card shows a choice already made
  (`active`), or links its title with `href`.
- **A router's `to`, `replace` and `target`** — an e-mail has no router:
  `NxLinkButton`'s `to` is a URL, and `NxIconButton`, which takes an `href`,
  stands for material-vue's `IconLinkButton`. `ResponsiveLinkButton`, which
  hides its text on a narrow screen, is not mirrored: a mail client's support
  of the media query it needs is too uneven to hide a button's words on.
- **A badge over a corner** — a mail client positions nothing: `NxCountBadge`
  sets its badge after its content, on the same line.
- **`NxActivity`** — material-vue's `Activity` is not a feed: it keeps a part
  of a page mounted while hidden, to show it again without losing its state.
  An e-mail has no state to keep, and what is hidden is left out of it with
  `v-if`. An activity feed is `NxTimeline`.
- **A rating a reader sets in the e-mail** — `NxRating` is read only, or a row
  of links: a form field runs script, which an e-mail does not.
- **A relative logo or brand link** — refused by `ui()`: a mail client loads
  nothing relative, so `brand.logo.src` and `brand.url` are absolute
  `http(s)` URLs.

## Shipped

The last ten, newest first, each with the version it came in. Everything
before is in the [CHANGELOG](../CHANGELOG.md).

- **A colour chosen at send time, v1.5.0** ([#149](https://github.com/softistx/nxgt-mail/issues/149)) —
  `brand.color: BRAND_COLOR_AT_SEND` builds a mail once, and `recolor` colours
  it per sender. The brand colour also lifts the dark button to 3:1 on the dark
  card and reaches labels and links at AA on the paper.
- **Modern look** ([#127](https://github.com/softistx/nxgt-mail/issues/127)) —
  buttons, links and the OTP code drawn as `@softistx/material` draws them
  (its sizes, weights, pill radius, hover and link underline), a card with
  material's radius, border and shadow, and a round `NxKindBadge` (`security`,
  `success`, `action`) at the top of the card through `NxLayout`'s `kind`.
  First slice, [#128](https://github.com/softistx/nxgt-mail/issues/128).
  Second slice, [#129](https://github.com/softistx/nxgt-mail/issues/129): the
  header's logo (120px wide, or 32px tall when `width` or `height` is given) or wordmark, a footer with the reason, "Sent by
  {brand}" and a help link (`brand.supportUrl`), and `NxOptional`, the markers
  of a logo or link only known when the e-mail is sent.
  Third slice, [#130](https://github.com/softistx/nxgt-mail/issues/130): the
  `security` variant of `NxAlert` (the amber of the security badge, with a dark
  twin) and `NxSummaryData`'s lines in the neutral `border` colour.

- **A stable surface, v1.0.0** — semantic versioning from here: a breaking
  change waits for the next major; a new default for a theme token is a
  minor, a token renamed or removed a major. The `@softistx/mail-config` peer
  moves to `^1.0.0`, so upgrade the `@softistx/mail*` packages together. Nothing is
  removed or renamed.
- **Optional dark info, v1.0.0** — `color-info-dark` and
  `color-info-foreground-dark`, the same pattern as `color-primary-dark` and
  `color-muted-dark`: defaulting to their light value, so a project that never
  sets them is unaffected. `NxLink` and `NxStatusIndicator`'s `info` tone —
  both on a ground that always flips — carry it; `NxAlert`'s `info` variant
  and `NxTimeline`'s `info` marker keep the light colour, since their own
  ground has no dark twin. Reported by a consumer measuring `NxLink`'s
  default contrast: at v1.0.0, 2.63:1 on the light card and 6.78:1 on the dark
  one — no single `color-info` cleared WCAG AA's 4.5:1 on both (the default is
  now `#005bb4` in light and `#54a2ff` in dark, both over it). See
  [Dark mode](guide/dark-mode.md#which-tokens-have-a-dark-value).
- **The optional dark tokens reach every remaining component, v0.7.0** —
  `color-primary-dark`/`color-primary-foreground-dark` now also carries
  `NxActionCard`'s active ring, icon box and indicator, `NxExtendedLabel`'s
  bar, `NxEventChip`'s bar and `selected` border, `NxFileList`'s extension
  badge and download link, `NxHighlightText`'s mark, `NxStatusIndicator`'s
  `primary` tone, `NxStepsItem`'s numbered circle and `NxSummaryData`'s row
  divider (`NxFileList`'s empty state, `NxRatioCard`'s right figure,
  `NxStatusIndicator`'s `neutral` tone and `NxStepsItem`'s body already
  carried `color-muted-dark` since 0.6.0) — nothing changes with no dark
  token set. Also fixed:
  `NxTypography`'s `caption` variant showed `color-foreground-dark`, not
  `color-muted-foreground-dark`, in dark mode (a stale class `twMerge`
  cannot drop on its own), and `NxProgress`'s track kept its default 20%
  dark tint even when a caller (`NxRatioCard`) retinted it, as `-15`; both
  now read the light tint back to pick the matching dark one.
  `NxHero`'s eyebrow, `NxListTile`'s idle and selected ground, and
  `NxEventChip`'s own ground stay un-wired to `color-primary-dark` on
  purpose — self-contained decorative grounds whose own text does not flip
  either. Also fixed, found by a downstream project measuring actual
  contrast in headless Chromium: `NxCode`, `NxAvatarFallback` and a table's
  footer pinned their text to the unflipped `color-foreground` over their
  own `bg-muted`, once flipped, at 1.36:1 — now `color-muted-foreground-dark`,
  at 11.87:1; and `NxAlert`'s six colour variants, `NxBanner`'s four tones,
  `NxEventChip`'s compact title, `NxListTile`'s subtitle/disabled title and
  `NxHero`'s description flipped to `color-muted-foreground-dark` over a
  ground that never flips (as low as 1.16:1 for a warning alert) — now
  un-flipped there too, since a text colour flips only if its own ground
  does. A spec renders every case with the dark tokens set and checks the
  contrast. See
  [Dark mode](guide/dark-mode.md#which-tokens-have-a-dark-value).
- **Optional dark muted, and two dark-primary fixes, v0.6.0** —
  `color-muted-dark` and `color-muted-foreground-dark`, the same pattern as
  `color-primary-dark`: defaulting to their light value, so a project that
  never sets them is unaffected. `NxCode`'s and `NxAvatarFallback`'s ground,
  `NxKbd`, `NxTimeline`'s default marker, a table's footer stripe,
  `NxAlert`'s `foreground` variant ground and every place muted text is used
  all carry it. Also fixed: the primary tints (`-15`/`-20`/`-40`/`-50`) now
  follow a project-set `color-primary-dark` instead of aliasing the light
  tint unconditionally, and `color-paper-dark` keeps mixing the light
  `color-primary`, never the dark one. See
  [Dark mode](guide/dark-mode.md#which-tokens-have-a-dark-value).
- **Optional dark primary, v0.5.0** — `color-primary-dark` and
  `color-primary-foreground-dark`, defaulting to their light value, so a
  project that never sets them is unaffected. Set them when a brand's
  near-black primary would otherwise melt into the dark card: `NxButton`,
  `NxLinkButton`, `NxIconButton`, `NxChip`, `NxBadge`'s default variant,
  `NxProgress` and `NxTimeline`'s `primary` marker all carry it, and
  `color-paper-dark` mixes it in place of the light value.
- **A placeholder where a number is computed fails the build, v0.4.0** —
  `NxAvatar`'s `size`, `NxLayout`'s `width` and `NxAvatarGroup`'s `max`
  given a placeholder failed silently (a truncated style, every avatar
  hidden); they now fail with the message the other computed props give. A
  spec checks every prop of every component against a placeholder.
- **Right-to-left languages, v0.4.0** — `NxLayout` writes `dir` on `<html>`,
  the body and the wrapper table, from `@softistx/mail-i18n`'s `dir` (or a small
  built-in fallback list of right-to-left scripts). `NxAlert`, `NxCompareCard`,
  `NxStatCard`, `NxTimeline` and `NxSeeAlso` mirror their physical CSS — a
  border side, a padding, an alignment, the see-also arrow — for the
  direction they build in. See
  [Right-to-left languages](guide/right-to-left.md).
- **Dark mode, v0.4.0** — `NxLayout` and the components follow the mail
  client's dark theme, mirroring `@nxgt/material-vue`'s dark tokens
  (background, foreground, card, card-foreground, accent, accent-foreground
  and border); `theme` overrides a dark token the same way it overrides a
  light one. `brand.logo` and `NxFigure` take a `darkSrc`, shown instead of
  `src` under dark mode. Gmail cannot be targeted from CSS and always shows
  the light styles.
- **Shared messages under `kebab-case` keys, v0.3.0** — `common.avatarGroup.more`
  is `common.avatar-group.more`, and so on for every multi-word key; an
  override under the old key is no longer read. The full list is in the
  [CHANGELOG](../CHANGELOG.md).
- **Layout and content components, v0.2.0** — `NxSpacer` (vertical space in
  the theme's steps, on Maizzle's `<Spacer>`), `NxExtendedLabel`,
  `NxHighlightText`, `NxKbd`, `NxCountBadge`, `NxActionCard`, `NxFigure`,
  `NxLinkButton`, `NxIconButton` (its icon an image by URL or a character)
  and `NxButtonGroup`, with material-vue's names and props, and the shared
  message `common.countBadge.label` in `en` and `fr`. A count, a query or
  an icon given as a placeholder fails the build.
