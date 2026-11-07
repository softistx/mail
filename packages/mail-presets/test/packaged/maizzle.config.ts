import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { presetLeadIns, presetReasons, presets } from '@softistx/mail-presets';
import { ui, uiCatalogues, uiFooterCatalogues } from '@softistx/mail-ui';

// The fixture's config, with @softistx/mail-ui and @softistx/mail-presets installed
// in node_modules/ — the build spec copies them there — as a project has them.
const mails = presets();

export default defineMailConfig({
	plugins: [
		ui({ brand: { name: 'Acme', url: 'https://acme.example' } }),
		i18n({
			locales: ['en', 'fr'],
			catalogues: [
				uiCatalogues,
				uiFooterCatalogues,
				mails.catalogues,
				presetReasons,
				presetLeadIns,
			],
			templates: [mails.templates],
		}),
	],
});
