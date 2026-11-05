import { defineMailConfig } from '@softistx/mail-config';
import { i18n } from '../../src/index';

// Every template in its own worker: each loads this file again.
export default defineMailConfig({
	plugins: [
		i18n({
			locales: ['en', 'fr'],
			rendererTypes: 'generated/parallel/mail.ts',
		}),
	],
	output: { path: 'dist-parallel' },
	parallel: { workers: 2, threshold: 0 },
});
