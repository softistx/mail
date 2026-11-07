import {
	type BrandGrounds,
	brandColors,
	contrast,
	DEFAULT_GROUNDS,
	isBrandColor,
} from '@softistx/mail/brand-color';

export { contrast };

/** The `card` ground of dark mode, as the theme's default `color-card-dark` renders (`modern.spec.ts`). */
export const DEFAULT_DARK_CARD = DEFAULT_GROUNDS.cardDark;

/** The six tokens mail-ui 1.4 set from a brand colour. */
const LEGACY_TOKENS = [
	'color-primary',
	'color-primary-foreground',
	'color-link',
	'color-link-dark',
	'color-link-10',
	'color-link-10-dark',
] as const;

/**
 * The six tokens a project that overrides a colour slot keeps: the button's
 * ground and text and the link in light and dark, taken from
 * `brandColors` (the one colour maths) on the project's `grounds`.
 */
export function brandColorTokens(
	color: string,
	grounds: Partial<BrandGrounds> = {},
): Record<string, string> {
	const all = brandColors(color, grounds, { strict: false });
	return Object.fromEntries(LEGACY_TOKENS.map((token) => [token, all[token]]));
}

/** The theme tokens that are the page's and the card's grounds, in light and in dark. */
const GROUND_TOKENS = [
	'color-background',
	'color-card',
	'color-background-dark',
	'color-card-dark',
] as const;

/**
 * The grounds a brand colour is reached on, read from the project's `theme`:
 * a `#rrggbb` token is taken as it is, an absent one is the theme's own
 * (`DEFAULT_GROUNDS`). A token set to anything else (an `oklch()` value, a
 * `var()`) has no known colour: the first one found is `unknown`.
 */
export function groundsOf(
	theme: Readonly<Record<string, string>> | undefined,
): {
	readonly grounds: Partial<BrandGrounds>;
	readonly unknown: (typeof GROUND_TOKENS)[number] | undefined;
} {
	const grounds: Record<string, string> = {};
	let unknown: (typeof GROUND_TOKENS)[number] | undefined;
	const keys = ['background', 'card', 'backgroundDark', 'cardDark'] as const;
	GROUND_TOKENS.forEach((token, i) => {
		const value = theme?.[token]?.trim();
		if (value === undefined) return;
		if (isBrandColor(value)) grounds[keys[i] as string] = value.toLowerCase();
		else unknown ??= token;
	});
	return { grounds, unknown };
}
