import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '../../src/index';

export default defineMailConfig({
	plugins: [
		i18n({
			locales: ['en', 'fr'],
			layout: 'flat',
			rendererTypes: false,
		}),
	],
	output: { path: 'dist-flat' },
});
