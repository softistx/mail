/**
 * `@softistx/mail-presets` — ready transactional e-mails for a Maizzle project
 * built with `@softistx/mail-ui` and `@softistx/mail-i18n`: verify-email,
 * reset-password, password-changed, email-changed, confirm-new-email,
 * account-deleted, sign-in-code, magic-link, new-sign-in, sign-up-attempted,
 * two-factor-enabled, two-factor-disabled, recovery-code-used, confirm-action,
 * welcome, invitation and invitation-accepted, in `en` and `fr`.
 *
 * ```ts
 * // maizzle.config.ts
 * import { defineMailConfig } from '@softistx/mail-config';
 * import { i18n } from '@softistx/mail-i18n';
 * import { presets } from '@softistx/mail-presets';
 * import { ui, uiCatalogues } from '@softistx/mail-ui';
 *
 * const mails = presets();
 *
 * export default defineMailConfig({
 *   plugins: [
 *     ui({ brand: { name: 'Acme', url: 'https://acme.example' } }),
 *     i18n({
 *       locales: ['en', 'fr'],
 *       catalogues: [uiCatalogues, mails.catalogues],
 *       templates: [mails.templates],
 *     }),
 *   ],
 * });
 * ```
 *
 * The built samples are in the package's `samples/` folder, on GitHub.
 */

export {
	PRESETS,
	type PresetName,
	type Presets,
	type PresetsOptions,
	presetCatalogues,
	presetLeadIns,
	presetReasons,
	presets,
	TEMPLATES_DIR,
} from './presets';
