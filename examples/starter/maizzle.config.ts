import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { presetReasons, presets } from '@softistx/mail-presets';
import {
	BRAND_COLOR_AT_SEND,
	ui,
	uiCatalogues,
	uiFooterCatalogues,
} from '@softistx/mail-ui';

// One ready e-mail from @softistx/mail-presets, built beside the project's own.
const mails = presets({ only: ['sign-in-code'] });

export default defineMailConfig({
	plugins: [
		ui({
			brand: {
				name: 'Acme',
				url: 'https://acme.example',
				// Built once; send.ts colours each e-mail with `recolor`.
				color: BRAND_COLOR_AT_SEND,
			},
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
});
