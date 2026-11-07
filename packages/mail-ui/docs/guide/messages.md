# Shared messages

This page is for the messages `@softistx/mail-ui` brings to `@softistx/mail-i18n`:
what they are, how your catalogues override them, and what a project in
another locale writes.

```ts
// maizzle.config.ts
import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues } from '@softistx/mail-ui';

export default defineMailConfig({
	plugins: [
		ui({ brand: { name: 'Acme', url: 'https://acme.example' } }),
		i18n({ locales: ['en', 'fr'], catalogues: [uiCatalogues] }),
	],
});
```

```vue
<!-- emails/welcome.vue -->
<template>
  <NxLayout>
    <NxTypography>{{ t('common.greeting', { name: placeholder('name') }) }}</NxTypography>
    <NxTypography>{{ t('welcome.body') }}</NxTypography>
    <NxTypography variant="caption">{{ t('common.footer.ignore') }}</NxTypography>
  </NxLayout>
</template>
```

Your `locales/en.json` and `locales/fr.json` hold `welcome.subject` and
`welcome.body`; the `common` keys come from `uiCatalogues`. The English build
starts with `Hello {{ name }},` and the footer says `You received this e-mail
because you have an account with Acme.`

## The messages

| Key | `en` | `fr` | Arguments |
| --- | --- | --- | --- |
| `common.greeting` | `Hello {name},` | `Bonjour {name},` | `name` |
| `common.footer.why` | `You received this e-mail because you have an account with {brand}.` | `Vous recevez cet e-mail parce que vous avez un compte chez {brand}.` | `brand` |
| `common.footer.sent-by` | `Sent by {brand}` | `Envoyé par {brand}` | `brand` |
| `common.footer.help` | `Need help? Contact us` | `Besoin d'aide ? Contactez-nous` | — |
| `common.footer.help-text` | `Need help? {url}` | `Besoin d'aide ? {url}` | `url`, the support URL |
| `common.footer.ignore` | `If you did not ask for this, you can ignore this e-mail.` | `Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail.` | — |
| `common.avatar-group.more` | `{count, plural, other {# more}}` | `{count, plural, one {# autre} other {# autres}}` | `count`, a number |
| `common.timeline.empty` | `No activity yet` | `Aucune activité pour le moment` | — |
| `common.metrics.of-target` | `of {target}` | `sur {target}` | `target` |
| `common.metrics.this-period` | `This period` | `Cette période` | — |
| `common.metrics.last-period` | `Last period` | `Période précédente` | — |
| `common.see-also` | `See also` | `Voir aussi` | — |
| `common.count-badge.label` | `{count, plural, one {# notification} other {# notifications}}` | `{count, plural, one {# notification} other {# notifications}}` | `count`, a number |
| `common.attributes` | `Attributes` | `Attributs` | — |
| `common.postal-address` | `Address` | `Adresse` | — |
| `common.opening-hours.label` | `Opening hours` | `Horaires d'ouverture` | — |
| `common.opening-hours.closed` | `Closed all day` | `Fermé toute la journée` | — |
| `common.opening-hours.days.sunday` … `.saturday` | `Sunday` … `Saturday` | `Dimanche` … `Samedi` | — |
| `common.contacts.label` | `Contacts` | `Contacts` | — |
| `common.contacts.types.email`, `.fax`, `.mobile`, `.phone`, `.website` | `E-mail`, `Fax`, `Mobile`, `Phone`, `Website` | `E-mail`, `Fax`, `Mobile`, `Téléphone`, `Site web` | — |
| `common.file-list.empty` | `No files` | `Aucun fichier` | — |
| `common.file-list.download` | `Download` | `Télécharger` | — |
| `common.file-list.size` | `{size} {unit, select, kb {KB} mb {MB} gb {GB} other {B}}` | `{size} {unit, select, kb {Ko} mb {Mo} gb {Go} other {o}}` | `size`, the number written in the locale; `unit`, `b`, `kb`, `mb` or `gb` |
| `common.rating.star` | `{value} of {max}` | `{value} sur {max}` | `value`, `max` |

```ts
import type { Catalogues } from '@softistx/mail-i18n';
import { uiCatalogues } from '@softistx/mail-ui';

const shared: Catalogues = uiCatalogues; // { en: { common: {…} }, fr: { common: {…} } }
```

`common.footer.why` is the one `<NxLayout>` writes itself, in its footer,
with the brand's name; `common.avatar-group.more` is the label `<NxAvatarGroup>`
gives its `+N`, for a screen reader; `common.timeline.empty` is what
`<NxTimeline>` writes for no events, unless given `empty`;
`common.metrics.of-target` is `<NxGoalCard>`'s `of 24`, with its `target`;
`common.metrics.this-period` and `common.metrics.last-period` label
`<NxCompareCard>`'s two boxes, unless given their `label`; `common.see-also`
heads `<NxSeeAlso>`, unless given `label`; `common.count-badge.label` is what
a screen reader hears for `<NxCountBadge>`'s badge. `common.attributes`,
`common.postal-address`, `common.opening-hours.label` and
`common.contacts.label` head `<NxAttributes>`, `<NxPostalAddress>`,
`<NxOpeningHours>` and `<NxContacts>`, unless given `label`; the days,
`common.opening-hours.closed` and the contact types are the titles and text
of their tiles. `common.file-list.empty` is what `<NxFileList>` writes for no
files, unless given `empty`, `common.file-list.download` its link, and
`common.file-list.size` a size in bytes; `common.rating.star` is how
`<NxRating>` reads a star and its row, `4 of 5`. The other two,
`common.greeting` and `common.footer.ignore`, are for your templates.

## The footer's three optional keys

These three are in `uiFooterCatalogues`, not in `uiCatalogues`: list it beside
`uiCatalogues` to opt in (`catalogues: [uiCatalogues, uiFooterCatalogues]`).
Without them a project with its own `de.json` would be asked for three more
keys, so they stay out of the fallback catalogue.

`common.footer.sent-by` is the line under the reason, with the brand linked
when `brand.url` is set. `<NxLayout>` writes it when your catalogues have the
key, and shows the bare name when they do not; `<NxLayout sentBy>` fails the
build without the key.
`common.footer.help` and `common.footer.help-text` are read only when
`brand.supportUrl` is set, each behind `has`: a project that lacks one gets no
help line (HTML or `.txt`), never a failed build. `help-text` is the one line of the `.txt` that carries
the URL.

## `<NxLayout>` needs `common.footer.why`

Once `i18n()` is in the plugins, `<NxLayout>` calls
`t('common.footer.why', { brand })`. Without `uiCatalogues`, and without the
key in your catalogues, the build fails:

```text
Error: i18n: fr: welcome calls t('common.footer.why'), which is not a key of the catalogues
```

Pass `catalogues: [uiCatalogues]`, or write the key yourself. The layout
formats it even when you fill its `footer` slot, so the key is needed either
way.

Without `@softistx/mail-i18n`, `<NxLayout>` calls nothing and the footer shows the
brand's name alone.

## Overriding a message

Your catalogues are merged **over** `uiCatalogues`, key by key: write the
keys you want to change, and keep the others.

```json
// locales/en.json
{
	"common": { "greeting": "Hi {name}," },
	"welcome": { "subject": "Welcome to Acme, {name}", "body": "Your account is ready." }
}
```

```json
// locales/fr.json — no common: the 31 French messages are uiCatalogues'
{
	"welcome": { "subject": "Bienvenue chez Acme, {name}", "body": "Votre compte est prêt." }
}
```

The English build writes `Hi {{ name }},`, the French one
`Bonjour {{ name }},`; both keep the 30 other `common` messages from the
package. The merge rules — several sources, a
message replacing a group — are in `@softistx/mail-i18n`'s
[Catalogues](https://github.com/softistx/nxgt-mail/blob/develop/packages/mail-i18n/docs/guide/catalogues.md#catalogues-from-a-package).

The merged catalogues are checked as your own are, against the fallback
locale: an override in `fr` may leave `{name}` out, but not use an argument
the `en` message does not declare.

## Another locale

`uiCatalogues` has `en` and `fr`. For any other locale, your catalogue writes
the 31 `common` keys, or the build fails on the first one missing:

```text
Error: i18n: de: common.footer.ignore is missing — en, the fallback locale, has it
```

```json
// locales/de.json
{
	"common": {
		"greeting": "Hallo {name},",
		"footer": {
			"why": "Sie erhalten diese E-Mail, weil Sie ein Konto bei {brand} haben.",
			"ignore": "Wenn Sie dies nicht angefordert haben, können Sie diese E-Mail ignorieren."
		},
		"avatar-group": { "more": "{count, plural, other {# weitere}}" },
		"timeline": { "empty": "Noch keine Aktivität" },
		"metrics": {
			"of-target": "von {target}",
			"this-period": "Dieser Zeitraum",
			"last-period": "Vorheriger Zeitraum"
		},
		"see-also": "Siehe auch",
		"count-badge": { "label": "{count, plural, one {# Benachrichtigung} other {# Benachrichtigungen}}" },
		"attributes": "Attribute",
		"postal-address": "Adresse",
		"opening-hours": {
			"label": "Öffnungszeiten",
			"closed": "Ganztägig geschlossen",
			"days": {
				"sunday": "Sonntag",
				"monday": "Montag",
				"tuesday": "Dienstag",
				"wednesday": "Mittwoch",
				"thursday": "Donnerstag",
				"friday": "Freitag",
				"saturday": "Samstag"
			}
		},
		"contacts": {
			"label": "Kontakte",
			"types": {
				"email": "E-Mail",
				"fax": "Fax",
				"mobile": "Mobil",
				"phone": "Telefon",
				"website": "Website"
			}
		},
		"file-list": {
			"empty": "Keine Dateien",
			"download": "Herunterladen",
			"size": "{size} {unit, select, kb {KB} mb {MB} gb {GB} other {B}}"
		},
		"rating": { "star": "{value} von {max}" }
	},
	"welcome": { "subject": "Willkommen bei Acme, {name}", "body": "Ihr Konto ist bereit." }
}
```

`<NxLayout>` passes `{brand}` to `common.footer.why` and `common.footer.sent-by`,
the brand's name, `{url}` to `common.footer.help-text`, and
`<NxGoalCard>` `{target}` to `common.metrics.of-target`, `<NxCountBadge>`
`{count}` to `common.count-badge.label`, `<NxFileList>` `{size}` and `{unit}`
to `common.file-list.size`, and `<NxRating>` `{value}` and `{max}` to
`common.rating.star`. A translation may
leave one out; it cannot add another argument.

## See also

- [Components](components.md#nxlayout) — the layout's footer slot, and the
  components that write a shared message.
- `@softistx/mail-i18n`'s
  [Templates](https://github.com/softistx/nxgt-mail/blob/develop/packages/mail-i18n/docs/guide/templates.md)
  — `t` and `placeholder`.
