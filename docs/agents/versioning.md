# Versioning

## Versioning, since 1.0

Every package is `1.x`, and follows the policies of
[`docs/plan-1.0.md`](../.././docs/plan-1.0.md):

- **A breaking change is a major**, as its table defines one per package. A
  cosmetic change to rendered HTML (spacing, colour) is a minor.
- **A renamed export keeps its old name as a `@deprecated` alias until the
  next major**, and its doc comment says so.
- **`@softistx/mail-presets` peers `@softistx/mail` for one reason**: to gate the
  manifest-format floor (its builds are format 2, which a renderer before 1.5.0
  does not read). It imports nothing from it.
- **Internal peers are `workspace:^`**, published as `^1.0.0`, and move to
  the next major together, in one release.
- **TypeScript peer**: `^6.0.3 || ^7.0.0` for `@softistx/mail`, `-smtp`, `-resend` and `-config`. The Vue template packages (`-i18n`, `-ui`, `-presets`) stay `^6.0.3` until vue-tsc supports TypeScript 7: vue-tsc 3.3.11, 3.3.13 (TypeScript 7.0.2) and 3.4.5 (last tried 2026-12-30, TypeScript 7.1.2) all fail `bun run typecheck:templates` with `Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './lib/tsc' is not defined by "exports"` (`resolveTscPath` in `vue-tsc/index.js`). Retry on the next vue-tsc release.
- **`@softistx/mail-ui` pins vue-tsc exactly** (`3.4.4`): 3.3.14 failed `typecheck:templates` with TS7006 on `emails/details.vue` (softistx/mail#181); 3.4.0 passed (2026-12-05), and 3.4.4 passes (2026-12-22).
- **Each README names its Node floor**, next to its peers; there is no
  `engines` field. `@softistx/mail`, `-smtp`, `-resend` and `-bumail` run on Node `>=20`;
  the four build-time packages run wherever `maizzle build` does — Node
  `^22.22.3`, `^24.15.0` or `>=26`, the range Maizzle 6's own dependencies
  (`postcss-merge-longhand`) require. CI checks both floors.
