import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '@softistx/mail-i18n';
import { ui, uiCatalogues, uiFooterCatalogues } from '../../src/index';

// A token overridden, its dark twins too, and the project's own NxBadge in
// override/components.
export default defineMailConfig({
	plugins: [
		ui({
			brand: { name: 'Acme' },
			theme: {
				'color-primary': '#0f766e',
				'color-primary-dark': '#f4f4f5',
				'color-primary-foreground-dark': '#18181b',
				'color-muted-dark': '#1e293b',
				'color-muted-foreground-dark': '#e2e8f0',
			},
		}),
		i18n({
			locales: ['en', 'fr'],
			catalogues: [uiCatalogues, uiFooterCatalogues],
		}),
	],
	root: 'override',
	output: { path: 'dist-override' },
});
