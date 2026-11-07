import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues, uiFooterCatalogues } from '@softistx/mail-ui';
import { presetLeadIns, presetReasons, presets } from '../../src/index';

// Every preset with a neutral brand: what `bun run samples` copies to samples/.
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
	server: { checks: { clients: ['gmail', 'outlook', 'apple-mail'] } },
});
