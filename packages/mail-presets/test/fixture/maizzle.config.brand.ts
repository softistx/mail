import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues, uiFooterCatalogues } from '@softistx/mail-ui';
import { presetReasons, presets } from '../../src/index';

// The same presets with a brand colour (the button and the links take it),
// and without `presetLeadIns`: the callout keeps its one sentence.
const mails = presets();

export default defineMailConfig({
	plugins: [
		ui({
			brand: { name: 'Acme', url: 'https://acme.example', color: '#6366f1' },
		}),
		i18n({
			locales: ['en', 'fr'],
			catalogues: [
				uiCatalogues,
				uiFooterCatalogues,
				mails.catalogues,
				presetReasons,
			],
			templates: [mails.templates],
		}),
	],
	output: { path: 'dist-brand' },
});
