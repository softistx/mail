import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues, uiFooterCatalogues } from '@softistx/mail-ui';
import { presetReasons, presets } from '../../src/index';

// Two presets, the project's own welcome.vue in override/, and one message
// of a preset overridden in override-locales/.
const mails = presets({ only: ['welcome', 'sign-in-code'] });

export default defineMailConfig({
	plugins: [
		ui({ brand: { name: 'Acme' } }),
		i18n({
			locales: ['en', 'fr'],
			dir: 'override-locales',
			emails: 'override',
			catalogues: [
				uiCatalogues,
				uiFooterCatalogues,
				mails.catalogues,
				presetReasons,
			],
			templates: [mails.templates],
		}),
	],
	output: { path: 'dist-override' },
});
