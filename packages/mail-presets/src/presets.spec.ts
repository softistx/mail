import { describe, expect, test } from 'bun:test';
import { emailKey } from '@softistx/mail-i18n';
import {
	PRESETS,
	presetCatalogues,
	presetLeadIns,
	presetReasons,
	presets,
	TEMPLATES_DIR,
} from './presets';

const refuses = (options: unknown, message: string) =>
	expect(() => presets(options as never)).toThrow(new TypeError(message));

describe('presets — wiring mistakes', () => {
	test('refuses options that are not an object', () => {
		const message =
			"presets: options must be an object, as { only: ['verify-email'] }";
		refuses(null, message);
		refuses(['welcome'], message);
	});

	test('refuses only that is not a list of presets', () => {
		const empty =
			"presets: only must list at least one preset, as ['verify-email']";
		refuses({ only: [] }, empty);
		refuses({ only: 'welcome' }, empty);
		refuses(
			{ only: ['sign-in'] },
			`presets: only holds something that is not a preset — name one of ${PRESETS.join(', ')}`,
		);
		refuses(
			{ only: ['welcome', 'welcome'] },
			'presets: only holds the same preset twice',
		);
	});
});

describe('presets — what it answers', () => {
	test('every preset by default, with every message', () => {
		expect(presets()).toEqual({
			templates: { dir: TEMPLATES_DIR },
			catalogues: presetCatalogues,
		});
	});

	test('only the presets asked for, and their messages with the shared ones', () => {
		const { templates, catalogues } = presets({
			only: ['sign-in-code'],
		});
		expect(templates).toEqual({ dir: TEMPLATES_DIR, emails: ['sign-in-code'] });
		expect(Object.keys(catalogues.en ?? {})).toEqual([
			'presets',
			'sign-in-code',
		]);
		expect(Object.keys(catalogues.fr ?? {})).toEqual([
			'presets',
			'sign-in-code',
		]);
	});

	test('a template and a group of messages for every preset, in every locale', async () => {
		for (const name of PRESETS) {
			expect(await Bun.file(`${TEMPLATES_DIR}/${name}.vue`).exists()).toBe(
				true,
			);
			for (const catalogue of Object.values(presetCatalogues)) {
				expect(catalogue[emailKey(name)]).toBeObject();
			}
		}
	});

	test('hands out frozen catalogues: a project overrides a message in its own', () => {
		expect(Object.isFrozen(presetCatalogues)).toBe(true);
		expect(Object.isFrozen(presetCatalogues.en)).toBe(true);
		expect(Object.isFrozen(presetCatalogues.en?.welcome)).toBe(true);
	});

	test('every preset sets its kind and has a reason in every locale', async () => {
		const Kinds = {
			security: [
				'new-sign-in',
				'password-changed',
				'email-changed',
				'two-factor-disabled',
				'recovery-code-used',
				'sign-up-attempted',
				'account-deleted',
			],
			success: ['welcome', 'two-factor-enabled', 'invitation-accepted'],
			action: [
				'verify-email',
				'magic-link',
				'sign-in-code',
				'reset-password',
				'confirm-action',
				'confirm-new-email',
				'invitation',
			],
		};
		expect(Object.values(Kinds).flat().sort()).toEqual([...PRESETS].sort());
		for (const [kind, names] of Object.entries(Kinds)) {
			for (const name of names) {
				const source = await Bun.file(`${TEMPLATES_DIR}/${name}.vue`).text();
				expect(source).toContain(`<NxLayout kind="${kind}"`);
				// Read behind `has`: a project that does not list presetReasons keeps building.
				expect(source).toContain(
					`:reason="has('${name}.reason') ? t('${name}.reason'`,
				);
				for (const catalogue of Object.values(presetReasons)) {
					const group = catalogue[emailKey(name)] as Record<string, unknown>;
					expect(group.reason).toBeString();
					expect((group.reason as string).length).toBeGreaterThan(0);
				}
				// Not in the fallback catalogues: a new key there is a major.
				for (const catalogue of Object.values(presetCatalogues)) {
					const group = catalogue[emailKey(name)] as Record<string, unknown>;
					expect(group.reason).toBeUndefined();
				}
			}
		}
	});

	test('presetReasons holds only the reasons, one per preset, frozen', () => {
		expect(Object.isFrozen(presetReasons)).toBe(true);
		for (const catalogue of Object.values(presetReasons)) {
			expect(Object.keys(catalogue).sort()).toEqual(
				PRESETS.map(emailKey).sort(),
			);
			expect(Object.isFrozen(catalogue.welcome)).toBe(true);
		}
		expect(Object.keys(presetReasons)).toEqual(Object.keys(presetCatalogues));
	});

	test('the lead-in keys are opt-in: not in presetCatalogues, even under `only`', () => {
		expect(Object.isFrozen(presetLeadIns)).toBe(true);
		for (const catalogue of Object.values(presetLeadIns)) {
			expect(Object.keys(catalogue.presets as object).sort()).toEqual([
				'not-you-action',
				'not-you-lead',
			]);
		}
		for (const catalogue of Object.values(
			presets({ only: ['welcome'] }).catalogues,
		)) {
			expect(catalogue.presets).not.toHaveProperty('not-you-lead');
		}
		for (const catalogue of Object.values(presetCatalogues)) {
			expect(catalogue.presets).not.toHaveProperty('not-you-action');
		}
	});

	test('a title takes at most six words, in every locale', () => {
		for (const [locale, catalogue] of Object.entries(presetCatalogues)) {
			for (const name of PRESETS) {
				const { title } = catalogue[emailKey(name)] as { title: string };
				const words = title.split(/\s+/).length;
				expect(words, `${locale} ${name}: ${title}`).toBeLessThanOrEqual(6);
			}
		}
	});
});
