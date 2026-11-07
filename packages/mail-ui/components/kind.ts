/**
 * What `NxKindBadge` and `NxLayout`'s `kind` share. Shipped as source: Maizzle
 * compiles it with the components that import it.
 */

/** What an e-mail is about, as `NxKindBadge` and `NxLayout`'s `kind` say. */
export type MailKind = 'security' | 'success' | 'action';

/**
 * The look of each kind: its ground and glyph colours (light, with the dark
 * twin class), and the glyph, which reads `←` instead of `→` in a
 * right-to-left e-mail.
 */
export const KIND_LOOK: Record<
	MailKind,
	{ class: string; glyph: string; rtlGlyph?: string }
> = {
	security: {
		class:
			'bg-kind-security nx-dark-bg-kind-security text-kind-security-foreground nx-dark-text-kind-security',
		glyph: '\u26A0\uFE0E',
	},
	success: {
		class:
			'bg-kind-success nx-dark-bg-kind-success text-kind-success-foreground nx-dark-text-kind-success',
		glyph: '\u2713',
	},
	action: {
		class:
			'bg-kind-action nx-dark-bg-kind-action text-kind-action-foreground nx-dark-text-kind-action',
		glyph: '\u2192',
		rtlGlyph: '\u2190',
	},
};
