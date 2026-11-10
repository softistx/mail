# Troubleshooting `@softistx/mail-i18n`

Each entry is headed by the message you see. The last section holds the traps
that fail no build — a build that succeeds and is wrong. Search this page for
the words of your message.

How the messages are shaped:

- **A wiring mistake is a `TypeError`**, from the call you wrote: `i18n: …`
  when `maizzle.config.ts` loads, `createTranslator: …` when your server
  creates its translator. Fix the call.
- **A build failure is a plain `Error` starting `i18n:`**, naming what to fix
  (the locale, the template, the key or the file). It has no `code`: it is a
  mistake in the templates or the catalogues, to fix, not a condition to
  catch. The catalogues are checked when `maizzle.config.ts` loads, before
  any template is built; a template is checked while it is rendered; the
  subjects and the files after the build.
- **A run-time failure is a plain `Error` starting `t:`**, from the `t` that
  `createTranslator` answers, and like a build failure it is a mistake to
  fix. It throws where `@nxgt/i18n` would answer the key: an e-mail is not
  sent with a key in it.
- **The error's own message never holds the text of a message.** Its
  `cause` may: a "could not be formatted" error keeps the formatter's error
  as its `cause`, and that error quotes the message, for debugging. A
  catalogue's text is not a secret; the values filled at send time never
  reach these errors.

The samples below use the locales `en` (the fallback locale) and `fr`, the
template `emails/verify-email.vue`, and keys such as `verify-email.title`.

## Index

**Install and types**
- [Which `moduleResolution` is supported](#install-and-types)
- [`TS2664` after installing from GitHub Packages: a second `vue` is installed](#ts2664-after-installing-from-github-packages-a-second-vue-is-installed)
- [`Cannot find module './generated/mail' or its corresponding type declarations`](#cannot-find-module-generatedmail-or-its-corresponding-type-declarations)

**Wiring**
- [`i18n: options must be an object, as { locales: ['en', 'fr'] }`](#i18n-options-must-be-an-object-as--locales-en-fr-)
- [`i18n: locales must hold at least one locale, as ['en', 'fr']`](#i18n-locales-must-hold-at-least-one-locale-as-en-fr)
- [`i18n: locales holds something that is not a locale — write each as a BCP 47 tag, as en or pt-BR`](#i18n-locales-holds-something-that-is-not-a-locale--write-each-as-a-bcp-47-tag-as-en-or-pt-br)
- [`i18n: locales holds the same locale twice`](#i18n-locales-holds-the-same-locale-twice)
- [`i18n: fallbackLocale must be one of locales`](#i18n-fallbacklocale-must-be-one-of-locales)
- [`i18n: dir must be a folder of the project`](#i18n-dir-must-be-a-folder-of-the-project)
- [`i18n: messages must be a module path, as './i18n/messages.ts'`](#i18n-messages-must-be-a-module-path-as-i18nmessagests)
- [`i18n: dir and messages cannot both be set — messages replaces the folder`](#i18n-dir-and-messages-cannot-both-be-set--messages-replaces-the-folder)
- [`i18n: layout must be 'nested' or 'flat'`](#i18n-layout-must-be-nested-or-flat)
- [`i18n: catalogues must be a list of catalogues by locale, as [{ en: {...}, fr: {...} }]`](#i18n-catalogues-must-be-a-list-of-catalogues-by-locale-as--en--fr--)
- [`i18n: templates must be a list of template folders, as [{ dir: '/abs/path/emails' }] — emails, when given, names at least one, each once`](#i18n-templates-must-be-a-list-of-template-folders-as--dir-abspathemails---emails-when-given-names-at-least-one-each-once)
- [`i18n: templates[0] has no template sign-in.vue — name one of its e-mails`](#i18n-templates0-has-no-template-sign-invue--name-one-of-its-e-mails)
- [`i18n: templates[0] holds no template — is … the folder of a package's e-mails?`](#i18n-templates0-holds-no-template--is--the-folder-of-a-packages-e-mails)
- [`i18n: templates[0] and templates[1] both have welcome.vue — keep one with emails: [...], or write the project's own in its folder`](#i18n-templates0-and-templates1-both-have-welcomevue--keep-one-with-emails--or-write-the-projects-own-in-its-folder)
- [`i18n: rendererTypes must be the path of a .ts file, as generated/mail.ts, or false`](#i18n-renderertypes-must-be-the-path-of-a-ts-file-as-generatedmailts-or-false)
- [`createTranslator: catalogues must be an object of catalogues by locale, as { en, fr }`](#createtranslator-catalogues-must-be-an-object-of-catalogues-by-locale-as--en-fr-)
- [`createTranslator: getLanguage must be a locale or a function that answers one`](#createtranslator-getlanguage-must-be-a-locale-or-a-function-that-answers-one)

**Catalogues** — when `maizzle.config.ts` loads
- [`i18n: locales/fr.json is missing — every locale has a catalogue`](#i18n-localesfrjson-is-missing--every-locale-has-a-catalogue)
- [`i18n: locales/fr.json is not valid JSON`](#i18n-localesfrjson-is-not-valid-json)
- [`i18n: fr: the catalogue must be an object of messages`](#i18n-fr-the-catalogue-must-be-an-object-of-messages)
- [`i18n: en: verify-email.title must be a message (a string) or an object of messages`](#i18n-en-verify-emailtitle-must-be-a-message-a-string-or-an-object-of-messages)
- [`i18n: en: verify_email is not camelCase or kebab-case — every segment of a key is one or the other, and nested rather than dotted, as verify-email.title`](#i18n-en-verify_email-is-not-camelcase-or-kebab-case--every-segment-of-a-key-is-one-or-the-other-and-nested-rather-than-dotted-as-verify-emailtitle)
- [`i18n: en: verify-email.greeting is not a valid ICU message (EXPECT_ARGUMENT_CLOSING_BRACE)`](#i18n-en-verify-emailgreeting-is-not-a-valid-icu-message-expect_argument_closing_brace)
- [`i18n: en: verify-email.greeting uses {first_name}, which is not camelCase — an argument is a camelCase name, as {firstName}`](#i18n-en-verify-emailgreeting-uses-first_name-which-is-not-camelcase--an-argument-is-a-camelcase-name-as-firstname)
- [`i18n: en: verify-email.expires uses {minutes} as number and as date`](#i18n-en-verify-emailexpires-uses-minutes-as-number-and-as-date)
- [`i18n: fr: verify-email.title is missing — en, the fallback locale, has it`](#i18n-fr-verify-emailtitle-is-missing--en-the-fallback-locale-has-it)
- [`i18n: fr: verify-email.titel is not a key of en, the fallback locale`](#i18n-fr-verify-emailtitel-is-not-a-key-of-en-the-fallback-locale)
- [`i18n: fr: verify-email.title uses {name}, which en does not declare`](#i18n-fr-verify-emailtitle-uses-name-which-en-does-not-declare)
- [`i18n: fr: verify-email.expires uses {minutes} as date, and en declares it as number`](#i18n-fr-verify-emailexpires-uses-minutes-as-date-and-en-declares-it-as-number)
- [`i18n: locales/fr/mails.json is missing — locales/en/mails.json exists`](#i18n-localesfrmailsjson-is-missing--localesenmailsjson-exists)
- [`i18n: locales/en/sign_in.json: sign_in is not camelCase or kebab-case — a file path segment is a key segment too, as mails or sign-in`](#i18n-localesensign_injson-sign_in-is-not-camelcase-or-kebab-case--a-file-path-segment-is-a-key-segment-too-as-mails-or-sign-in)
- [`i18n: en: mails is defined by both locales/en.json and locales/en/mails.json`](#i18n-en-mails-is-defined-by-both-localesenjson-and-localesenmailsjson)
- [`i18n: ./i18n/messages.ts could not be loaded (<reason>)`](#i18n-i18nmessagests-could-not-be-loaded-reason)
- [`i18n: ./i18n/messages.ts has no default export — export the resources object, or a function that returns it`](#i18n-i18nmessagests-has-no-default-export--export-the-resources-object-or-a-function-that-returns-it)
- [`i18n: ./i18n/messages.ts's default export could not be run (<reason>)`](#i18n-i18nmessagestss-default-export-could-not-be-run-reason)
- [`i18n: ./i18n/messages.ts's default export must be a resources object ({ en: {...}, fr: {...} }) or a function that returns one`](#i18n-i18nmessagestss-default-export-must-be-a-resources-object--en--fr---or-a-function-that-returns-one)
- [`i18n: ./i18n/messages.ts is missing the fr locale`](#i18n-i18nmessagests-is-missing-the-fr-locale)

**Templates** — while `maizzle build` renders
- [`[Vue warn]: Unhandled error during execution of render function`](#vue-warn-unhandled-error-during-execution-of-render-function)
- [`i18n: emails/Welcome.vue is not a kebab-case name — name a template as verify-email.vue`](#i18n-emailswelcomevue-is-not-a-kebab-case-name--name-a-template-as-verify-emailvue)
- [`i18n: emails/verify-email.vue is not built through the i18n plugin — leave content to it, and put templates in emails/`](#i18n-emailsverify-emailvue-is-not-built-through-the-i18n-plugin--leave-content-to-it-and-put-templates-in-emails)
- [`i18n: en: verify-email calls t('verify-email.titel'), which is not a key of the catalogues`](#i18n-en-verify-email-calls-tverify-emailtitel-which-is-not-a-key-of-the-catalogues)
- [`i18n: en: verify-email calls t('verify-email.expires') without {minutes}`](#i18n-en-verify-email-calls-tverify-emailexpires-without-minutes)
- [`i18n: en: verify-email passes {minutes} to verify-email.expires as a string — the message uses it as a number`](#i18n-en-verify-email-passes-minutes-to-verify-emailexpires-as-a-string--the-message-uses-it-as-a-number)
- [`i18n: en: verify-email passes {name} to verify-email.title, which does not use it`](#i18n-en-verify-email-passes-name-to-verify-emailtitle-which-does-not-use-it)
- [`i18n: en: verify-email calls t('verify-email.title') with arguments that are not an object, as { name: placeholder('name') }`](#i18n-en-verify-email-calls-tverify-emailtitle-with-arguments-that-are-not-an-object-as--name-placeholdername-)
- [`i18n: en: verify-email passes a placeholder to {plan}, which verify-email.title chooses on with a select — a placeholder always chooses other`](#i18n-en-verify-email-passes-a-placeholder-to-plan-which-verify-emailtitle-chooses-on-with-a-select--a-placeholder-always-chooses-other)
- [`i18n: en: verify-email calls placeholder() with a name that is not camelCase — as placeholder('firstName')`](#i18n-en-verify-email-calls-placeholder-with-a-name-that-is-not-camelcase--as-placeholderfirstname)
- [`i18n: fr: welcome gives {{ link }} a default, but a URL attribute starts with it — the renderer checks the scheme of a value a send gives, never of a default; leave the fallback out`](#i18n-fr-welcome-gives--link--a-default-but-a-url-attribute-starts-with-it--the-renderer-checks-the-scheme-of-a-value-a-send-gives-never-of-a-default-leave-the-fallback-out)
- [`i18n: en: welcome gives the default of {{ preheader }} a placeholder {{ team }}, which has a default of its own — a default is filled with the values of the send only; pass a value the build knows`](#i18n-en-welcome-gives-the-default-of--preheader--a-placeholder--team--which-has-a-default-of-its-own--a-default-is-filled-with-the-values-of-the-send-only-pass-a-value-the-build-knows)
- [`i18n: <file> is not valid JSON — it is written while welcome renders in en; delete .maizzle/defaults and build again`](#i18n-file-is-not-valid-json--it-is-written-while-welcome-renders-in-en-delete-maizzledefaults-and-build-again)
- [`i18n: <file> does not hold an object of defaults — delete .maizzle/defaults and build again`](#i18n-file-does-not-hold-an-object-of-defaults--delete-maizzledefaults-and-build-again)
- [`i18n: en: welcome calls placeholder('preheader', …) with a fallback that is not text — as placeholder('preheader', t('welcome.preheader'))`](#i18n-en-welcome-calls-placeholderpreheader--with-a-fallback-that-is-not-text--as-placeholderpreheader-twelcomepreheader)
- [`i18n: en: welcome gives placeholder('preheader', …) two different fallbacks — a variable has one default`](#i18n-en-welcome-gives-placeholderpreheader--two-different-fallbacks--a-variable-has-one-default)
- [`i18n: en: verify-email.sent-on could not be formatted`](#i18n-en-verify-emailsent-on-could-not-be-formatted)

**Manifest and subject** — after the build
- [`i18n: welcome has no subject — add welcome.subject to the catalogues`](#i18n-welcome-has-no-subject--add-welcomesubject-to-the-catalogues)
- [`i18n: en: verify-email.subject uses {minutes} as a number — a subject's arguments are placeholders, filled at send time as strings`](#i18n-en-verify-emailsubject-uses-minutes-as-a-number--a-subjects-arguments-are-placeholders-filled-at-send-time-as-strings)
- [`i18n: en: welcome.subject chooses on {kind} with a select — a subject's arguments are placeholders, which always choose other`](#i18n-en-welcomesubject-chooses-on-kind-with-a-select--a-subjects-arguments-are-placeholders-which-always-choose-other)
- [`i18n: fr/welcome.html is empty — a tag of its template resolved to no component; list the plugin that brings it, as ui()`](#i18n-frwelcomehtml-is-empty--a-tag-of-its-template-resolved-to-no-component-list-the-plugin-that-brings-it-as-ui)
- [`i18n: welcome was not built in fr`](#i18n-welcome-was-not-built-in-fr)
- [`i18n: ../text/welcome.en.txt was written outside the output folder — …`](#i18n-textwelcomeentxt-was-written-outside-the-output-folder--the-i18n-plugin-lays-out-every-e-mail-set-no-plaintextdestination-and-no-output-path-in-a-template)
- [`i18n: custom/welcome.html is not where the i18n plugin puts an e-mail — set no output path in a template`](#i18n-customwelcomehtml-is-not-where-the-i18n-plugin-puts-an-e-mail--set-no-output-path-in-a-template)
- [`i18n: src/index.ts was not written by i18n() — point rendererTypes at a file of its own`](#i18n-srcindexts-was-not-written-by-i18n--point-renderertypes-at-a-file-of-its-own)

**Run time** — `createTranslator`'s `t`
- [`t: the language is not a locale of the catalogues — pick one with pickLocale`](#t-the-language-is-not-a-locale-of-the-catalogues--pick-one-with-picklocale)
- [`t: fr: verify-email.titel is not a key`](#t-fr-verify-emailtitel-is-not-a-key)
- [`t: en: verify-email.expires could not be formatted`](#t-en-verify-emailexpires-could-not-be-formatted)

**Upgrading**
- [`i18n: en: verify-email calls t('verifyEmail.action'), which is not a key of the catalogues`](#i18n-en-verify-email-calls-tverifyemailaction-which-is-not-a-key-of-the-catalogues)

**Traps: a build that succeeds and is wrong**
- [`[Vue warn]: Property "name" was accessed during render but is not defined on instance.`](#vue-warn-property-name-was-accessed-during-render-but-is-not-defined-on-instance)
- [A link's placeholder is prefixed with a domain](#a-links-placeholder-is-prefixed-with-a-domain)
- [`.maizzle/` shows up in `git status`](#maizzle-shows-up-in-git-status)
- [A `.maizzle/i18n/` folder is left after upgrading](#a-maizzlei18n-folder-is-left-after-upgrading)
- [`No templates found`, or old templates, when Maizzle is built from a worker thread](#no-templates-found-or-old-templates-when-maizzle-is-built-from-a-worker-thread)
- [The editor says `Property 't' does not exist` in a template, or completes no key](#the-editor-says-property-t-does-not-exist-in-a-template-or-completes-no-key)
- [The editor flags a key you just added to a catalogue](#the-editor-flags-a-key-you-just-added-to-a-catalogue)
- [Biome reports `parse` errors in a template as soon as you edit it](#biome-reports-parse-errors-in-a-template-as-soon-as-you-edit-it)
- [A `messages` module does not reload under `maizzle serve`](#a-messages-module-does-not-reload-under-maizzle-serve)
- [A bug in `@softistx/mail-i18n` itself](#a-bug-in-nxgtmail-i18n-itself)

---

## Install and types

Resolve as a bundler does (`"moduleResolution": "bundler"`, as Maizzle's jiti
loader does): that is the supported contract. `nodenext` and `node16` are out
of contract — they may work today, and are not tested.

### `Cannot find module './generated/mail' or its corresponding type declarations`

**When:** `tsc` or `vue-tsc` (TS2307), or the editor, on the code that sends
— `import type { MailEmails } from './generated/mail'` — in a fresh clone,
or in CI, before any `maizzle build`.
**Why:** `generated/mail.ts` is written by each build and git-ignored, as
`dist/` is: until the project has been built once, it does not exist.
**Fix:** build before type-checking, in the script CI runs too:

```json
{
  "scripts": {
    "typecheck": "maizzle build && tsc --noEmit"
  }
}
```

In an editor, run `maizzle build` once after cloning, and again when an
e-mail gains or loses a variable.

### `TS2664` after installing from GitHub Packages: a second `vue` is installed

**When:** a declaration build (`tsc`, `vue-tsc`) fails with `TS2664: Invalid
module name in augmentation, module 'vue' cannot be found`, after installing
from GitHub Packages.
**Why:** GitHub Packages drops `peerDependenciesMeta`, so the optional peers of
`@softistx/i18n-vue` (`nuxt`, `@nuxt/kit`, `vite`) install as required, and
`nuxt` can pull in its own `vue`. Two copies of `vue` exist and the
augmentation lands on the wrong one.
**Fix:** pin one `vue` in the root `package.json` of the consumer:

```json
{
  "overrides": {
    "vue": "^3.5.0"
  }
}
```

Run `bun install` again and check with `bun pm ls vue` that one copy is left.

---

## Wiring

### `i18n: options must be an object, as { locales: ['en', 'fr'] }`

**When:** loading `maizzle.config.ts`, when `i18n` is called with nothing,
`null`, or a string such as `i18n('en')`.
**Why:** `i18n` takes one object of options; `locales` is the one it
requires.
**Fix:**

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';

export default defineMailConfig({
  plugins: [i18n({ locales: ['en', 'fr'] })],   // not i18n('en')
});
```

### `i18n: locales must hold at least one locale, as ['en', 'fr']`

**When:** loading `maizzle.config.ts`, when `locales` is missing, empty, or a
single string — or the locales passed alone, `i18n(['en', 'fr'])`: a list is
an object, and it has no `locales`.
**Why:** the plugin builds each template once per locale; with none there is
nothing to build.
**Fix:**

```ts
i18n({ locales: ['en'] });   // not locales: 'en', not i18n(['en'])
```

### `i18n: locales holds something that is not a locale — write each as a BCP 47 tag, as en or pt-BR`

**When:** loading `maizzle.config.ts`, for a locale such as `'EN'`, `'pt_BR'`,
`'french'` or `''`.
**Why:** a locale names a catalogue (`locales/pt-BR.json`) and an output
folder, and is handed to `Intl` to format numbers and dates. It is a BCP 47
tag: a lowercase language of two or three letters, then `-` and subtags.
**Fix:**

```ts
i18n({ locales: ['en', 'pt-BR'] });   // not 'EN', not 'pt_BR'
```

### `i18n: locales holds the same locale twice`

**When:** loading `maizzle.config.ts`, when a locale is listed twice —
often after joining two lists.
**Why:** each locale is built once, into its own files; a duplicate would
write the same files twice.
**Fix:**

```ts
i18n({ locales: [...new Set([...ours, ...shared])] });
```

### `i18n: fallbackLocale must be one of locales`

**When:** loading `maizzle.config.ts`, when `fallbackLocale` is set to a
locale `locales` does not list.
**Why:** every other catalogue is checked against the fallback locale's; it
must have a catalogue itself.
**Fix:**

```ts
i18n({ locales: ['en', 'fr'], fallbackLocale: 'en' });
```

Leave `fallbackLocale` out to use the first locale of `locales`.

### `i18n: dir must be a folder of the project`

The option named is `dir` or `emails`.

**When:** loading `maizzle.config.ts`, when `dir` (the catalogues' folder) or
`emails` (the templates' folder) is not a string, or is empty.
**Why:** both are paths from the project's root, where `maizzle` runs.
**Fix:**

```ts
i18n({ locales: ['en', 'fr'], dir: 'i18n', emails: 'templates' });
```

Leave them out for the defaults, `locales` and `emails`.

### `i18n: messages must be a module path, as './i18n/messages.ts'`

**When:** loading `maizzle.config.ts`, when `messages` is not a string, or is
an empty string.
**Why:** `messages` replaces `dir`: a module path from the project's root,
whose default export is the resources object.
**Fix:**

```ts
i18n({ locales: ['en', 'fr'], messages: './i18n/messages.ts' });
```

### `i18n: dir and messages cannot both be set — messages replaces the folder`

**When:** loading `maizzle.config.ts`, when both `dir` and `messages` are set.
**Why:** they are two ways to answer the same question — where the project's
own catalogues are — and only one can win.
**Fix:** keep one:

```ts
i18n({ locales: ['en', 'fr'], messages: './i18n/messages.ts' });   // not dir: 'locales', messages: '…'
```

### `i18n: layout must be 'nested' or 'flat'`

**When:** loading `maizzle.config.ts`, for any other `layout`.
**Why:** `nested` writes `dist/en/verify-email.html`; `flat` writes
`dist/verify-email.en.html`. There is no third way.
**Fix:**

```ts
i18n({ locales: ['en', 'fr'], layout: 'flat' });
```

### `i18n: catalogues must be a list of catalogues by locale, as [{ en: {...}, fr: {...} }]`

**When:** loading `maizzle.config.ts`, when `catalogues` is one set of
catalogues rather than a list of them — `catalogues: uiCatalogues` — or the
list holds something else than an object of catalogues keyed by locale:
`null`, or a locale whose catalogue is a string (`[{ en: 'Hello' }]`).
**Why:** `catalogues` is a list, so that several packages can each ship
their messages. Each entry is keyed by locale, like the project's
`locales/<locale>.json`; each is merged key by key under the next, and the
project's own catalogues over all of them.
**Fix:** wrap it in a list, even when there is one:

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues } from '@softistx/mail-ui';

export default defineMailConfig({
  plugins: [
    ui({ brand: { name: 'Acme' } }),
    i18n({ locales: ['en', 'fr'], catalogues: [uiCatalogues] }),   // not catalogues: uiCatalogues
  ],
});
```

### `i18n: templates must be a list of template folders, as [{ dir: '/abs/path/emails' }] — emails, when given, names at least one, each once`

**When:** loading `maizzle.config.ts`, when `templates` is one folder rather
than a list of them, as in `templates: mails.templates`. It also appears when
an entry of the list is not `{ dir, emails? }` with `dir` an absolute path
and `emails` a list of at least one name, each once. Examples:
`[{ dir: 'presets' }]`, `[{ dir, emails: 'welcome' }]`, `[{ dir, emails: [] }]`,
`[{ dir, emails: ['welcome', 'welcome'] }]`, or the folder alone as a string.
**Why:** `templates` is a list, so that several packages can each ship
templates, and each `dir` is absolute because a package answers where it is
installed, not a path from your project. An empty `emails` would build
nothing from the folder; leave it out to build every e-mail of it. The
project's `emails/` comes first, so a template of the same name there
replaces a package's.
**Fix:** wrap it in a list, even when there is one:

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { presets } from '@softistx/mail-presets';
import { ui, uiCatalogues } from '@softistx/mail-ui';

const mails = presets();

export default defineMailConfig({
  plugins: [
    ui({ brand: { name: 'Acme' } }),
    i18n({
      locales: ['en', 'fr'],
      catalogues: [uiCatalogues, mails.catalogues],
      templates: [mails.templates],   // not templates: mails.templates
    }),
  ],
});
```

### `i18n: templates[0] has no template sign-in.vue — name one of its e-mails`

**When:** loading `maizzle.config.ts`, so `maizzle build` stops before any
template is built. It happens when an entry of `templates` lists in `emails`
a name its folder has no `.vue` file for. Common causes are a typo, a name
with `.vue`, or an e-mail the package renamed or does not ship. The message
names the entry by its place in `templates`.
**Why:** `emails` keeps the templates it names and no other, so a name with
no template would silently build nothing.
**Fix:** name a template of that folder, without `.vue`. For
`@softistx/mail-presets`, let `presets({ only })` write the entry. It checks the
names when it is called, and TypeScript checks them too:

```ts
import { presets } from '@softistx/mail-presets';

const mails = presets({ only: ['verify-email', 'sign-in-code'] });

i18n({
  locales: ['en', 'fr'],
  catalogues: [uiCatalogues, mails.catalogues],
  templates: [mails.templates],   // not [{ dir: TEMPLATES_DIR, emails: ['sign-in'] }]
});
```

### `i18n: templates[0] holds no template — is … the folder of a package's e-mails?`

The message names the folder, as an absolute path, where `…` is here.

**When:** loading `maizzle.config.ts`, so `maizzle build` stops before any
template is built. It happens when an entry of `templates` points at a folder
that does not exist, or that holds no `.vue` file. Common causes are a `dir`
written by hand that names the package's root rather than its `emails/`
folder, a typo in the path, or a package installed without its templates.
**Why:** an entry of `templates` is a package's folder of e-mails. One that
holds none would build nothing from it, and the build would pass.
**Fix:** take the entry from the package rather than writing its path. For
`@softistx/mail-presets`, `presets().templates` is the folder its templates ship
in:

```ts
import { presets } from '@softistx/mail-presets';

const mails = presets();

i18n({
  locales: ['en', 'fr'],
  catalogues: [uiCatalogues, mails.catalogues],
  templates: [mails.templates],   // not [{ dir: '/…/node_modules/@softistx/mail-presets' }]
});
```

When the entry comes from the package and the error remains, reinstall it:
its templates are missing from `node_modules`.

### `i18n: templates[0] and templates[1] both have welcome.vue — keep one with emails: [...], or write the project's own in its folder`

**When:** loading `maizzle.config.ts`, so `maizzle build` stops before any
template is built. It happens when two entries of `templates` each ship an
e-mail of the same name.
**Why:** each e-mail is built once, under its name. Between two packages,
neither is the obvious one, so the build refuses to pick. The project's own
`emails/` is not concerned: a template there replaces a package's of the same
name, on purpose.
**Fix:** keep the e-mail from one package only, with `emails` on the other,
or write the project's own `emails/welcome.vue`, which replaces both:

```ts
i18n({
  locales: ['en', 'fr'],
  templates: [
    { dir: onboardingDir },                                  // its welcome.vue is the one built
    { dir: accountDir, emails: ['verify-email', 'reset-password'] },   // not its welcome.vue
  ],
});
```

With `@softistx/mail-presets`, `presets({ only: [...] })` writes that entry, and
leaves out the presets not named.

### `i18n: rendererTypes must be the path of a .ts file, as generated/mail.ts, or false`

**When:** loading `maizzle.config.ts`, when `rendererTypes` is `true`, an
empty string, a number, or a path that does not end in `.ts`
(`'generated/mail.d.json'`, `'generated/'`).
**Why:** `rendererTypes` says where each build writes `MailEmails`, the type
`createMailRenderer<MailEmails>` takes: a TypeScript module the code that
sends imports, resolved against the folder `maizzle` runs in. It is written
by default; there is nothing to turn on.
**Fix:** leave it out for `generated/mail.ts`, give the path of a `.ts` file,
or `false` for no file:

```ts
i18n({ locales: ['en', 'fr'] });                                        // generated/mail.ts
i18n({ locales: ['en', 'fr'], rendererTypes: 'src/generated/mail.ts' }); // elsewhere
i18n({ locales: ['en', 'fr'], rendererTypes: false });                  // none
```

See [The manifest — the renderer's types](guide/manifest.md#the-renderers-types--generatedmailts).

### `createTranslator: catalogues must be an object of catalogues by locale, as { en, fr }`

**When:** calling `createTranslator`, with `null`, `undefined` or no argument
— typically a JSON import that answered nothing.
**Why:** the first argument is the catalogues, keyed by locale.
**Fix:**

```ts
import { createTranslator } from '@softistx/mail-i18n';
import en from './locales/en.json';
import fr from './locales/fr.json';

const t = createTranslator({ en, fr }, 'en');
```

### `createTranslator: getLanguage must be a locale or a function that answers one`

**When:** calling `createTranslator`, with a second argument that is neither a
string nor a function — often the result of calling the function instead of
passing it, when that result is `undefined`.
**Why:** the language is read at each call of `t`, from a locale or from a
function; it is not fixed from a value that may be missing.
**Fix:**

```ts
import { pickLocale } from '@softistx/mail';
import { createTranslator } from '@softistx/mail-i18n';

const t = createTranslator({ en, fr }, () =>
  pickLocale(user.locale, ['en', 'fr'], 'en'),
);
```

---

## Catalogues

These fail when `maizzle.config.ts` loads: `maizzle build` and `maizzle serve`
stop before any template is built. The locale in the message is the
catalogue's; fix that file.

### `i18n: locales/fr.json is missing — every locale has a catalogue`

**When:** loading `maizzle.config.ts`, when a locale of `locales` has no
`<dir>/<locale>.json`.
**Why:** every locale is built from its own catalogue; a missing one would
leave every key untranslated.
**Fix:** add the file, with every key of the fallback locale's catalogue —
or remove the locale from `locales`. A catalogue is named by its locale
exactly: `locales/pt-BR.json` for `pt-BR`.

### `i18n: locales/fr.json is not valid JSON`

**When:** loading `maizzle.config.ts`, for an empty file, a trailing comma, a
comment, or single quotes.
**Why:** a catalogue is read with `JSON.parse`; JSON5 and JSONC are not
accepted.
**Fix:** find the mistake with a JSON parser, which points at it:

```sh
bun -e "JSON.parse(await Bun.file('locales/fr.json').text())"
```

### `i18n: fr: the catalogue must be an object of messages`

**When:** loading `maizzle.config.ts`, when a catalogue's JSON is an array, a
string, or `null`.
**Why:** a catalogue is an object: its keys are the first segments of the
message keys.
**Fix:**

```json
{ "verify-email": { "title": "Confirmez votre adresse" } }
```

### `i18n: en: verify-email.title must be a message (a string) or an object of messages`

**When:** loading `maizzle.config.ts`, for a value that is a number, a
boolean, `null` or an array.
**Why:** a leaf is an ICU message, always a string; a number goes in the
message as an argument, not as its value.
**Fix:**

```json
{ "verify-email": { "expires": "The link expires in {minutes, plural, one {# minute} other {# minutes}}." } }
```

### `i18n: en: verify_email is not camelCase or kebab-case — every segment of a key is one or the other, and nested rather than dotted, as verify-email.title`

**When:** loading `maizzle.config.ts`, for a key in snake_case, starting with
a capital, or written with a dot (`"verifyEmail.title"` as one key).
**Why:** a key is `camelCase` or `kebab-case` segments, one object per
segment. Our own convention is `kebab-case`; `camelCase` stays accepted so a
project migrates on its own schedule. The subject of `emails/verify-email.vue`
is looked up as `verify-email.subject`, so the template's kebab-case name is
already a key.
**Fix:**

```json
{ "verify-email": { "title": "Confirm your e-mail address" } }
```

not `{ "verify_email": { … } }`, and not `{ "verifyEmail.title": "…" }`.

### `i18n: en: verify-email.greeting is not a valid ICU message (EXPECT_ARGUMENT_CLOSING_BRACE)`

The reason in brackets is the ICU parser's own code.

**When:** loading `maizzle.config.ts`, for a message the ICU parser refuses:
an unclosed `{`, a `plural` without an `other` case, a literal `{` that is not
quoted.
**Why:** every message is parsed at build time, so none fails later. Only
the parser's code is kept: the error names the key, not the message's text.
**Fix:** close the argument, give each `plural` and `select` an `other` case,
and quote a literal brace with apostrophes:

```json
{
  "verify-email": {
    "greeting": "Hello {name},",
    "code": "Your code is '{'{code}'}'."
  }
}
```

### `i18n: en: verify-email.greeting uses {first_name}, which is not camelCase — an argument is a camelCase name, as {firstName}`

**When:** loading `maizzle.config.ts`, for an argument in snake_case,
kebab-case, or starting with a capital.
**Why:** an argument is also the name of a placeholder, and every name is
camelCase.
**Fix:**

```json
{ "verify-email": { "greeting": "Hello {firstName}," } }
```

### `i18n: en: verify-email.expires uses {minutes} as number and as date`

**When:** loading `maizzle.config.ts`, for a message that uses one argument
as two kinds — `{minutes, number}` and `{minutes, date}`, or a `plural` and a
`date`.
**Why:** each argument has one kind, read from the message, and a template's
value is checked against it; one value cannot be both.
**Fix:** use two arguments:

```json
{ "verify-email": { "expires": "Expires in {minutes, number} minutes, at {at, time, short}." } }
```

### `i18n: fr: verify-email.title is missing — en, the fallback locale, has it`

**When:** loading `maizzle.config.ts`, when a key of the fallback locale's
catalogue is not in another locale's.
**Why:** every locale is built from its own catalogue, with no fallback at
build time: a missing translation fails the build rather than writing the
fallback's text, or the key, into a French e-mail.
**Fix:** add the key to `locales/fr.json`. Keys are sorted in the check, so
the first missing key is reported; there may be others.

### `i18n: fr: verify-email.titel is not a key of en, the fallback locale`

**When:** loading `maizzle.config.ts`, when a locale's catalogue has a key the
fallback locale's does not — usually a typo, or a key renamed in one file
only.
**Why:** the fallback locale's catalogue is the reference; a key only a
translation has cannot be used by a template.
**Fix:** rename the key to match, or add it to the fallback locale's
catalogue first.

### `i18n: fr: verify-email.title uses {name}, which en does not declare`

**When:** loading `maizzle.config.ts`, when a translation uses an argument the
fallback locale's message does not.
**Why:** the fallback locale's message declares the arguments a template
passes; one only the translation uses would never be given a value. A
translation may leave an argument out.
**Fix:** add the argument to the fallback locale's message, or remove it from
the translation.

### `i18n: fr: verify-email.expires uses {minutes} as date, and en declares it as number`

**When:** loading `maizzle.config.ts`, when a translation uses an argument as
another kind than the fallback locale's message does.
**Why:** a template passes one value for every locale; it cannot be a number
in one and a date in the other.
**Fix:** use the same kind in both:

```json
{ "verify-email": { "expires": "Le lien expire dans {minutes, plural, one {# minute} other {# minutes}}." } }
```

### `i18n: locales/fr/mails.json is missing — locales/en/mails.json exists`

The reverse also happens: `i18n: locales/fr/mails.json exists, and
locales/en/mails.json does not — every locale has the same files`.

**When:** loading `maizzle.config.ts`, when a catalogue is
[split into folders](guide/catalogues.md#splitting-catalogues) and a file
under `<dir>/<locale>/` exists for one locale and not another.
**Why:** a folder file is checked the same way a flat key is: every locale
needs the same catalogue, down to which files it is split into.
**Fix:** add the missing file, with the same keys as the one that exists, or
remove it from every locale:

```json
// locales/fr/mails.json
{ "welcome": { "subject": "Bienvenue dans l'appli" } }
```

### `i18n: locales/en/sign_in.json: sign_in is not camelCase or kebab-case — a file path segment is a key segment too, as mails or sign-in`

**When:** loading `maizzle.config.ts`, for a folder or a file under
`<dir>/<locale>/` in `snake_case`, starting with a capital, or with a dot in
its name other than the `.json` extension.
**Why:** a folder file's path is a key prefix, so each segment of it — every
folder name, and the file's own basename — is a key segment too, checked the
same way as a key written inside the file.
**Fix:** rename the folder or the file:

```
locales/en/sign-in.json   # not sign_in.json
```

### `i18n: en: mails is defined by both locales/en.json and locales/en/mails.json`

**When:** loading `maizzle.config.ts`, when two catalogue sources claim the
same key: the flat file and a folder file (`locales/en.json`'s `mails` key
and `locales/en/mails.json`), or two folder files whose paths nest one under
the other. In that second case, `locales/en/auth.json` claims the whole
`auth` prefix for itself — even a key under `auth` that `auth.json`'s own
content does not have — so `locales/en/auth/sign-in.json`, which would add to
that prefix, collides on `auth` itself, not on `sign-in`.
**Why:** each key comes from exactly one file; two files writing the same key
would have one silently win, and which one would depend on the order files
are read in.
**Fix:** keep the key in one file only, and remove it from the other — not
also in `locales/en.json`'s own `mails` key:

```json
// locales/en/mails.json
{ "welcome": { "subject": "Welcome to the app" } }
```

### `i18n: ./i18n/messages.ts could not be loaded (<reason>)`

The path is `messages` as given; the reason in brackets is the error the
`import()` threw.

**When:** loading `maizzle.config.ts`, with `messages` set, when the module
does not exist, has a syntax error, or throws while it runs.
**Why:** `messages` is loaded with a plain dynamic `import()`, resolved
against the project's root.
**Fix:** fix the path, or the module's own error.

### `i18n: ./i18n/messages.ts has no default export — export the resources object, or a function that returns it`

**When:** loading `maizzle.config.ts`, with `messages` set, when the module
has no `export default`.
**Why:** `messages` is read from the module's default export alone; a named
export is not looked at.
**Fix:**

```ts
// i18n/messages.ts
export default { en, fr };
```

### `i18n: ./i18n/messages.ts's default export could not be run (<reason>)`

The reason in brackets is what the function threw.

**When:** loading `maizzle.config.ts`, with `messages` set, when the default
export is a function and calling it throws.
**Why:** a function default export is called with no arguments, so its
result can be built at load time (from a database, an API, or anything else
JSON cannot express directly).
**Fix:** fix what the function does, or export the resources object
directly.

### `i18n: ./i18n/messages.ts's default export must be a resources object ({ en: {...}, fr: {...} }) or a function that returns one`

**When:** loading `maizzle.config.ts`, with `messages` set, when the default
export (or what it answers, once called) is not an object of catalogues by
locale — `null`, an array, a string.
**Why:** `messages` replaces `dir`; what it answers is read exactly as a
`dir`'s files, merged into one object first.
**Fix:**

```ts
// i18n/messages.ts
export default { en: { 'verify-email': { subject: 'Confirm' } }, fr: { 'verify-email': { subject: 'Confirmez' } } };
```

### `i18n: ./i18n/messages.ts is missing the fr locale`

**When:** loading `maizzle.config.ts`, with `messages` set, when the resources
object has no key for one of `locales`.
**Why:** every locale in `locales` needs its own catalogue, whether it comes
from `dir` or from `messages`.
**Fix:** add the locale to the module's default export:

```ts
export default { en, fr };   // not just { en }
```

---

## Templates

These fail while `maizzle build` renders a template. Maizzle builds the
locales in no set order, so the locale in the message is either one — `en`
in one run, `fr` in the next — and it names the first build that failed, not
the only locale concerned.

### `[Vue warn]: Unhandled error during execution of render function`

**When:** `maizzle build` stops with this warning, a stack trace, and the
Node.js version as the last line.
**Why:** a template's `t()` or `placeholder()` threw while Vue rendered it.
Vue prints its own warning, then the file and line of the `throw` in this
package, then the error — the useful line is in the middle.
**Fix:** look for the line starting `Error: i18n:`:

```
[Vue warn]: Unhandled error during execution of render function
  at <VerifyEmail >
…
Error: i18n: en: verify-email calls t('verify-email.titel'), which is not a key of the catalogues
    at Proxy.<anonymous> (…)
```

and find that message on this page.

### `i18n: emails/Welcome.vue is not a kebab-case name — name a template as verify-email.vue`

**When:** loading `maizzle.config.ts`, so `maizzle build` stops before any
template is built. For a template or a folder in PascalCase, camelCase,
snake_case, or with a dot in its name. Under `maizzle serve`, a file so named
added while the server runs is printed with `console.error`, and the server
keeps running without it; the next `maizzle build` fails on it.
**Why:** the name becomes the output file (`dist/en/welcome.html`), the key
of its messages (`welcome.subject`) and its name in the manifest; a
kebab-case name gives all three.
**Fix:** rename it, and its folders, in kebab-case:

```
emails/welcome.vue
emails/auth/reset-password.vue   → messages under auth.reset-password
```

### `i18n: emails/verify-email.vue is not built through the i18n plugin — leave content to it, and put templates in emails/`

**When:** `maizzle build`, on the first template, when the project sets
`content` itself.
**Why:** the plugin builds each template through one generated wrapper per
locale, under `.maizzle/emails/`, and lists those in `content`. A `content`
set in the project **replaces** the plugin's — arrays are not joined — so
Maizzle builds the templates directly, with no locale.
**Fix:** leave `content` out, and put every template in the `emails` folder
(or the folder the `emails` option names):

```ts
export default defineMailConfig({
  plugins: [i18n({ locales: ['en', 'fr'], emails: 'templates' })],
  // no content: the plugin sets it
});
```

### `i18n: en: verify-email calls t('verify-email.titel'), which is not a key of the catalogues`

**When:** `maizzle build`, rendering a template that calls `t()` with a key
no catalogue has — a typo, a key renamed in the catalogues, or a key that is
an object of messages (`t('verify-email')`).
**Why:** every locale has the same keys, so a key missing in one is missing
in all; the build fails rather than writing the key into the e-mail.
**Fix:** use a key of the catalogues, down to its message:

```vue
<Heading>{{ t('verify-email.title') }}</Heading>
```

### `i18n: en: verify-email calls t('verify-email.expires') without {minutes}`

**When:** `maizzle build`, when a template calls `t()` without an argument
the fallback locale's message uses.
**Why:** a message is formatted at build time; an argument it uses must have
a value then. A value only known at send time is a placeholder.
**Fix:**

```vue
<Text>{{ t('verify-email.expires', { minutes: 15 }) }}</Text>
<Text>{{ t('verify-email.greeting', { name: placeholder('name') }) }}</Text>
```

### `i18n: en: verify-email passes {minutes} to verify-email.expires as a string — the message uses it as a number`

The kinds are `string`, `number` and `date`, as the message uses the argument
and as the template passes it.

**When:** `maizzle build`, when a template passes a value of another kind
than the message uses: most often a `placeholder()` — always a string — to a
`plural`, a `number` or a `date`.
**Why:** a plural is chosen, and a number or a date is formatted, at build
time. A placeholder is only filled at send time, when there is no more ICU
to apply. A number is accepted for a string, and for a date (as a
timestamp).
**Fix:** pass the value itself when the build knows it; when only send time
knows it, write the message with a plain argument:

```vue
<Text>{{ t('verify-email.expires', { minutes: 15 }) }}</Text>
```

```json
{ "verify-email": { "expires-at": "The link expires at {time}." } }
```

```vue
<Text>{{ t('verify-email.expires-at', { time: placeholder('time') }) }}</Text>
```

### `i18n: en: verify-email passes {name} to verify-email.title, which does not use it`

**When:** `maizzle build`, when a template passes an argument the fallback
locale's message does not use.
**Why:** an argument no message uses is a value lost without a word — often
the sign that the message or the argument was renamed.
**Fix:** remove the argument, or add it to the message in every locale:

```vue
<Heading>{{ t('verify-email.title') }}</Heading>
```

### `i18n: en: verify-email calls t('verify-email.title') with arguments that are not an object, as { name: placeholder('name') }`

**When:** `maizzle build`, when a template passes its arguments as something
other than an object — a placeholder or a value on its own, or `null`.
**Why:** a message's arguments are named; `t` takes them as `{ name: value }`.
**Fix:**

```vue
<Text>{{ t('verify-email.greeting', { name: placeholder('name') }) }}</Text>
```

not `t('verify-email.greeting', placeholder('name'))`.

### `i18n: en: verify-email passes a placeholder to {plan}, which verify-email.title chooses on with a select — a placeholder always chooses other`

**When:** `maizzle build`, when a template passes `placeholder()` to an
argument the message chooses on with a `select`:
`t('verify-email.title', { plan: placeholder('plan') })` for
`"{plan, select, pro {Pro} other {Free}}"`.
**Why:** a `select` chooses at build time, and a placeholder is the string
`{{ plan }}` then: it always matches `other`, and the `pro` branch would never
be sent.
**Fix:** choose at build time with a value the build knows, or make one
e-mail (or one message) per case, and choose which to send in your
application:

```vue
<Heading>{{ t('verify-email.title', { plan: 'pro' }) }}</Heading>
```

### `i18n: en: verify-email calls placeholder() with a name that is not camelCase — as placeholder('firstName')`

**When:** `maizzle build`, for `placeholder()` called with no name, a name
with a space, in snake_case or kebab-case, or starting with a capital.
**Why:** the name is the variable the renderer fills at send time, and
`{{ first name }}` could not be read back from the built file.
**Fix:**

```vue
<Text>{{ t('verify-email.greeting', { name: placeholder('firstName') }) }}</Text>
```

### `i18n: fr: welcome gives {{ link }} a default, but a URL attribute starts with it — the renderer checks the scheme of a value a send gives, never of a default; leave the fallback out`

**When:** `maizzle build`, for `placeholder('link', 'https://…')` where a URL
attribute (`href`, `src`, `background`, `poster`, `action`) starts with
`{{ link }}` in any locale of the e-mail.
**Why:** the renderer checks that a URL variable a send gives is an `http:`,
`https:` or `mailto:` URL. A default would skip that check, and the scheme of a
link is the send's to give.
**Fix:** drop the fallback and pass the URL at every send:

```vue
<NxButton :href="placeholder('link')">{{ t('verify-email.action') }}</NxButton>
```

### `i18n: en: welcome gives the default of {{ preheader }} a placeholder {{ team }}, which has a default of its own — a default is filled with the values of the send only; pass a value the build knows`

**When:** `maizzle build`, for a fallback that holds the placeholder of another
variable that has a default too, or its own.
**Why:** a default is filled with the values a send gives, never with another
default, so the e-mail would go out with a literal `{{ team }}`.
**Fix:** give the fallback a value the build knows, or drop one of the two
defaults:

```vue
<NxLayout :preheader="placeholder('preheader', t('welcome.preheader', { team: brand.name }))">
```

### `i18n: <file> is not valid JSON — it is written while welcome renders in en; delete .maizzle/defaults and build again`

**When:** `maizzle build`, when reading the defaults a template left in
`.maizzle/defaults/<locale>/<email>.json`.
**Why:** the file was cut short or edited: a build interrupted while it was
written, or a hand edit. It is generated and git-ignored (`.maizzle/`).
**Fix:** delete the folder and build again:

```sh
rm -rf .maizzle/defaults && bunx maizzle build
```

### `i18n: <file> does not hold an object of defaults — delete .maizzle/defaults and build again`

**When:** `maizzle build`, when a `.maizzle/defaults/…json` file holds JSON that
is not an object (an array, `null`, a number).
**Why:** the file was edited or overwritten: the plugin writes an object of
variable names to texts.
**Fix:** as for the entry above, delete `.maizzle/defaults` and build again.

### `i18n: en: welcome calls placeholder('preheader', …) with a fallback that is not text — as placeholder('preheader', t('welcome.preheader'))`

**When:** `maizzle build`, for a second argument of `placeholder()` that is not
a string: a number, a `Date`, `null`.
**Why:** the fallback is the text the e-mail shows when a send leaves the
variable out; it is written in the manifest as text.
**Fix:** pass a string, usually a message:

```vue
<NxLayout :preheader="placeholder('preheader', t('welcome.preheader'))">
```

### `i18n: en: welcome gives placeholder('preheader', …) two different fallbacks — a variable has one default`

**When:** `maizzle build`, when one template calls `placeholder('preheader', …)`
twice with different texts.
**Why:** a variable has one default per locale, so the manifest could not say
which one a send gets.
**Fix:** pass the same fallback each time, or compute it once:

```vue
<script setup lang="ts">
const preheader = placeholder('preheader', t('welcome.preheader'));
</script>
```

### `i18n: en: verify-email.sent-on could not be formatted`

**When:** `maizzle build`, when a message is given a value that passes the
checks and still cannot be formatted — typically an invalid `Date`
(`new Date('')`) for a `date` or `time` argument.
**Why:** the formatter refused the value; its own error is the `cause` of
this one, printed under it. The `cause` may quote the message's text, which
this error's own message never does.
**Fix:** pass a valid date or timestamp:

```vue
<Text>{{ t('verify-email.sent-on', { at: new Date(Date.UTC(2026, 0, 2)) }) }}</Text>
```

---

## Manifest and subject

These fail after every template is built, while `dist/mail-manifest.json` is
written.

### `i18n: welcome has no subject — add welcome.subject to the catalogues`

**When:** `maizzle build`, after the templates, for a template whose key has
no `subject` — a new template, or one renamed.
**Why:** the subject is a message like any other, looked up from the
template's name: `emails/welcome.vue` reads `welcome.subject`,
`emails/auth/reset-password.vue` reads `auth.reset-password.subject`. An
e-mail is not sent without one.
**Fix:** add it to every catalogue:

```json
{ "welcome": { "subject": "Welcome, {name}" } }
```

### `i18n: en: verify-email.subject uses {minutes} as a number — a subject's arguments are placeholders, filled at send time as strings`

The kind is `number` or `date`.

**When:** `maizzle build`, after the templates, for a subject with a
`plural`, a `number` or a `date` argument.
**Why:** a subject is not rendered by a template, so its arguments get no
value at build time: each one becomes a placeholder, filled at send time
with a string. No ICU can be applied to it then.
**Fix:** use plain arguments in a subject:

```json
{ "verify-email": { "subject": "Confirm your e-mail address, {name}" } }
```

### `i18n: en: welcome.subject chooses on {kind} with a select — a subject's arguments are placeholders, which always choose other`

**When:** `maizzle build`, after the templates, for a subject with a
`select`.
**Why:** each argument of a subject becomes a placeholder, `{{ kind }}`, and a
`select` given that string always chooses `other`: the other branches would
never be sent.
**Fix:** write one subject, with plain arguments. When the subjects really
differ, make one e-mail per case:

```json
{ "welcome": { "subject": "Welcome, {name}" } }
```

### `i18n: fr/welcome.html is empty — a tag of its template resolved to no component; list the plugin that brings it, as ui()`

The message names the built file, in `en` or in `fr` from one run to the
next. It follows `[Vue warn]: Failed to resolve component: NxLayout`, one
such warning for each tag that did not resolve.

**When:** `maizzle build`, after the templates, when a template's outermost
tag is a component that nothing resolves. Most often `ui()` is missing from
the plugins while a template uses `<NxLayout>`, or a package's template,
under `node_modules`, uses a component that no plugin in the list resolves
for it. With `@softistx/mail-ui`'s `ui()` listed, the build stops earlier, on
`ui: <NxLayout> in emails/welcome.vue is no component — check its name, or add
the plugin or the components folder that brings it`, for any tag nested or
not.
**Why:** Vue renders a component it cannot resolve as nothing, and Maizzle
still writes the file, with its doctype alone. The e-mail would go out
blank, so the build stops.
**Fix:** list the plugin that brings the components. For the `Nx*`
components, it is `ui()`, which also resolves the tags of templates
installed from npm:

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues } from '@softistx/mail-ui';

export default defineMailConfig({
  plugins: [
    ui({ brand: { name: 'Acme' } }),
    i18n({ locales: ['en', 'fr'], catalogues: [uiCatalogues] }),
  ],
});
```

A template that reads `brand` stops earlier, while it renders, on
`TypeError: Cannot read properties of undefined (reading 'name')`. The cause
and the fix are the same.

### `i18n: welcome was not built in fr`

**When:** `maizzle build`, after the templates, when Maizzle wrote no HTML for
an e-mail in one of `locales`.
**Why:** the manifest lists every e-mail in every locale, and the sending
side relies on that. The build's files for that e-mail and locale hold no
file with the HTML extension (`output.extension`, `html` by default): the
file was not written, or a template changed its own output settings.
**Fix:** leave `content` and the output settings to the plugin and the
project config, and set none in a template.

### `i18n: ../text/welcome.en.txt was written outside the output folder — the i18n plugin lays out every e-mail; set no plaintext.destination and no output path in a template`

The path is relative to the output folder.

**When:** `maizzle build`, after the templates, when a built file is outside
`output.path`.
**Why:** the plugin decides where each e-mail's files go, per locale, and the
manifest points at them inside the output folder. A `plaintext.destination`,
or an output path set in a template, writes elsewhere.
**Fix:** remove `plaintext.destination` from the config and any output path
from the templates. To build somewhere else, set the project's `output.path`:

```ts
export default defineMailConfig({
  plugins: [i18n({ locales: ['en', 'fr'] })],
  output: { path: 'build/mails' },
});
```

### `i18n: custom/welcome.html is not where the i18n plugin puts an e-mail — set no output path in a template`

**When:** `maizzle build`, after the templates, when a file inside the output
folder is not at `<locale>/<email>.html` (or `<email>.<locale>.html` with
`layout: 'flat'`).
**Why:** the manifest reads the locale and the e-mail back from each file's
path. A template that sets its own output path breaks that.
**Fix:** remove the output path from the template, and use `layout` to choose
between the two layouts.

### `i18n: src/index.ts was not written by i18n() — point rendererTypes at a file of its own`

The path is `rendererTypes` as given.

**When:** `maizzle build`, after the manifest, when the file `rendererTypes`
names exists and does not start with the plugin's header line,
`// Generated by @softistx/mail-i18n from the build`.
**Why:** each build rewrites that file whole. The plugin replaces only a file
it wrote, so a path that points at a hand-written module — `src/index.ts`, a
typo, a shared `types.ts` — keeps it rather than losing its code.
**Fix:** give `rendererTypes` a file of its own, and import `MailEmails` from
it:

```ts
i18n({ locales: ['en', 'fr'], rendererTypes: 'src/generated/mail.ts' });
```

---

## Run time

### `t: the language is not a locale of the catalogues — pick one with pickLocale`

**When:** calling `t`, when the language — the second argument of
`createTranslator`, or the third of `t` — is not a key of the catalogues:
a recipient's `'de'`, a region such as `'fr-CA'`, or `undefined`. The
language is left out of the message.
**Why:** `t` does not choose a locale; given one it has no catalogue for, it
throws rather than answering the key.
**Fix:** choose the locale with `pickLocale`, which answers one of those you
support:

```ts
import { pickLocale } from '@softistx/mail';
import { createTranslator } from '@softistx/mail-i18n';
import en from './locales/en.json';
import fr from './locales/fr.json';

const t = createTranslator({ en, fr }, () =>
  pickLocale(user.locale, ['en', 'fr'], 'en'),
);
```

### `t: fr: verify-email.titel is not a key`

**When:** calling `t` with a key the language's catalogue does not have — a
typo, or a key that is an object of messages (`t('verify-email')`).
**Why:** where `@nxgt/i18n` answers the key, this `t` throws: an e-mail is
not sent with a key in it.
**Fix:** use a key of the catalogues, down to its message:

```ts
t('verify-email.subject', { name: 'Ada' });
```

### `t: en: verify-email.expires could not be formatted`

**When:** calling `t`, when the message cannot be formatted with the
arguments given — most often an argument left out, or an invalid `Date` for a
`date`.
**Why:** the formatter refused; its own error, which names the argument and
may quote the message's text, is the `cause` of this one. `createTranslator` does not check arguments as the
build does.
**Fix:** pass every argument the message uses:

```ts
t('verify-email.expires', { minutes: 15 });
```

---

## Upgrading

### `i18n: en: verify-email calls t('verifyEmail.action'), which is not a key of the catalogues`

**When:** after upgrading `@softistx/mail-i18n`, `@softistx/mail-ui` or
`@softistx/mail-presets` to a version whose catalogues moved to `kebab-case`
keys, on a template of your own that still calls `t()` with the old
`camelCase` key, or on a catalogue override you wrote under the old key.
**Why:** `@softistx/mail-i18n` accepts a `camelCase` or a `kebab-case` key —
this is not a format refusal — but a specific key that moved, such as
`verifyEmail` becoming `verify-email` in `@softistx/mail-presets` 0.3 and
`@softistx/mail-ui` 0.3, is gone under its old name. An override under the old
key in `locales/<locale>.json` is not an error by itself: it becomes a key
of its own, unread by any template. **This is silent only in the fallback
locale**: an override under the old key in the fallback locale's own file
(`locales/en.json`, with the default `fallbackLocale`) builds without
complaint, until a template still calls the old key, which then **is**
reported as this build failure, naming the key that does not exist. The
same override in another locale's file is not silent — the fallback
locale's catalogue never gained the old key, so that locale now holds a key
the fallback does not, and the build fails immediately, naming the locale
and the key:

```
i18n: fr: presets.linkExpires is not a key of en, the fallback locale
```

**Fix:** rename the key, in your override and in every template that calls
it, from its old `camelCase` form to the new one — see the package's
changeset for the full old → new list:

```json
// locales/en.json — before
{ "verifyEmail": { "action": "Yes, this is my address" } }
```

```json
// locales/en.json — after
{ "verify-email": { "action": "Yes, this is my address" } }
```

```vue
<!-- before -->
<NxButton :href="placeholder('link')">{{ t('verifyEmail.action') }}</NxButton>

<!-- after -->
<NxButton :href="placeholder('link')">{{ t('verify-email.action') }}</NxButton>
```

## Traps: a build that succeeds and is wrong

### `[Vue warn]: Property "name" was accessed during render but is not defined on instance.`

**When:** `maizzle build` succeeds, prints this warning once per locale, and
the built e-mail has nothing where `{{ name }}` was written in the template.
**Why:** a template is Vue: `{{ name }}` in its markup is an expression,
evaluated at build time, and `name` has no value then. Nothing is left for
the renderer to fill. When `name` does exist — a prop, a global property — it
is written in, silently.
**Fix:** write the placeholder with `placeholder()`, which puts `{{ name }}`
in the built file:

```vue
<Text>{{ placeholder('name') }}</Text>
<Text>{{ t('verify-email.greeting', { name: placeholder('name') }) }}</Text>
<Button :href="placeholder('link')">{{ t('verify-email.action') }}</Button>
```

### A link's placeholder is prefixed with a domain

**When:** `maizzle build` succeeds, and a link written as
`:href="placeholder('link')"` comes out as
`href="https://example.com/{{ link }}"`.
**Why:** Maizzle's `url.base` prefixes every relative URL, and a placeholder
looks like one. At send time the link is then the domain followed by the
whole URL filled in.
**Fix:** leave `url.base` off, and write the absolute URL of an image or a
static link in the template:

```ts
export default defineMailConfig({
  plugins: [i18n({ locales: ['en', 'fr'] })],
  // no url.base
});
```

### `.maizzle/` shows up in `git status`

**When:** after the first `maizzle build` or `maizzle serve`, `git status`
lists `.maizzle/emails/en/verify-email.vue` and one file per template and
locale.
**Why:** those are the wrappers the plugin generates, one per template and
locale, so that one build writes every locale. They are rewritten on every
build, and removed when their template is.
**Fix:** ignore the folder:

```gitignore
# .gitignore
.maizzle/
```

Never edit a wrapper: the change is lost on the next build.

### A `.maizzle/i18n/` folder is left after upgrading

**When:** after upgrading `@softistx/mail-i18n` from 0.1 to 0.2 or later,
`.maizzle/` holds both `i18n/` and `emails/`.
**Why:** 0.1 wrote the wrappers under `.maizzle/i18n/`; 0.2 writes them under
`.maizzle/emails/`, so that `maizzle serve` lists the e-mails under a folder
that says what they are. Nothing reads the old folder any more — not the
build, not `maizzle serve`, not the type-check — and the build output does
not move.
**Fix:** delete it, once:

```sh
rm -rf .maizzle/i18n
```

### `No templates found`, or old templates, when Maizzle is built from a worker thread

**When:** Maizzle's `build()` is called from code that runs in a worker
thread, such as a job runner or a Vitest `threads` pool. The build prints
`No templates found`, or builds templates that were since renamed or
removed, without the ones added.
**Why:** the plugin writes the wrappers under `.maizzle/emails/` only on the
main thread, so that the workers of a parallel build never write the same
file twice. From a worker thread it writes none, and the build finds whatever
wrappers are already there, or none at all.
**Fix:** run the build on the main thread. Spawn the command:

```ts
const child = Bun.spawn(['bunx', 'maizzle', 'build'], { cwd: 'mails', stdout: 'inherit', stderr: 'inherit' });
if ((await child.exited) !== 0) throw new Error('maizzle build failed');
```

or, under Vitest, run those tests in processes rather than threads:

```ts
// vitest.config.ts
export default { test: { pool: 'forks' } };
```

### The editor says `Property 't' does not exist` in a template, or completes no key

The same for `placeholder` or `locale`: `Property 'placeholder' does not exist
on type 'ComponentPublicInstance<…>'`. The build is not affected.

**When:** editing a template, in an editor with Vue's language tools, or in
`vue-tsc`.
**Why:** the types of `t` are in `.maizzle/nxgt-mail-i18n.d.ts`, which the
plugin writes each time the config loads. Either it has not been written yet
— a fresh clone, before any `maizzle prepare`, `serve` or `build` — or your
`tsconfig.json` does not include `.maizzle/*.d.ts`. A project that sets
Maizzle's `root`, or a Laravel project, has its `.maizzle/` elsewhere: include
that one.
**Fix:** keep the starter's include and write the file once:

```json
{ "include": ["**/*.vue", ".maizzle/*.d.ts"] }
```

```sh
bunx maizzle prepare
```

See [Editor and type checking](guide/editor.md).

### The editor flags a key you just added to a catalogue

`Argument of type '"welcome.footer"' is not assignable to parameter of type
'keyof TemplateMessages'`, for a key that is in `locales/en.json`.

**When:** right after adding a key, before the config loads again.
**Why:** the file lists the keys of the catalogues as they were when the
config last loaded.
**Fix:** save the catalogue under `maizzle serve`, which reloads the config,
or run `bunx maizzle prepare`.

### Biome reports `parse` errors in a template as soon as you edit it

`Expected a property, a shorthand property, a getter, a setter, or a method but
instead found '{ t('verify-email.title')'`, `type assertion are a TypeScript
only feature`, or `This class property name should be in camelCase` on a
component's tag — in the editor only; `biome check` reports nothing.

**When:** typing in a template that has no `<script>`, with Biome 2.5 as the
editor's linter.
**Why:** Biome's language server reads only the `<script>` of a `.vue` file
when it opens it, but re-reads a file without one as JavaScript from the first
change on. The template is fine; the editor's Biome is not reading it as Vue.
**Fix:** let Biome parse Vue templates — add this key to your existing
`biome.json` — then run **Biome: Restart** in the editor:

```json
{ "html": { "experimentalFullSupportEnabled": true } }
```

Biome then lints the templates too. A rule that cannot see a slot's text,
such as `useAnchorContent` on `<a><slot /></a>`, is silenced on its element:

```vue
<!-- biome-ignore lint/a11y/useAnchorContent: the link's text is the slot. -->
<a :href="href"><slot /></a>
```

### A `messages` module does not reload under `maizzle serve`

**When:** running `maizzle serve` with `i18n({ messages })`, a change to the
module (or to a file it imports) is not reflected — the config reloads (a
change to `maizzle.config.ts` itself always does), but the messages are
still the ones read when the server started.
**Why:** `messages` is loaded with a plain dynamic `import()`, with no
cache-busting: Node's and Bun's module registries cache it for the life of
the process, unlike `dir`'s JSON files, which are read fresh on every config
reload.
**Fix:** restart `maizzle serve` after editing the module or anything it
imports. `dir` does not have this trap — prefer it when editing catalogues
often matters more than a single module.

### A bug in `@softistx/mail-i18n` itself

A refusal of a catalogue or a template this page says is valid, a locale
built with another locale's text, or a manifest that does not list what the
build wrote, is a bug in this package. Open an issue on
[`softistx/nxgt-mail`](https://github.com/softistx/nxgt-mail/issues) with the
message, the package version, the Maizzle version, and the smallest
catalogue and template that reproduce it — never a real address or link.
