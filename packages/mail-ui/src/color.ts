import {
	type BrandGrounds,
	contrast,
	isBrandColor,
} from '@softistx/mail/brand-color';

export { contrast };

/** `from` mixed with `to` by `amount` (0 to 1), as `#rrggbb`. */
function mix(from: string, to: string, amount: number): string {
	const part = (at: number) =>
		Math.round(
			Number.parseInt(from.slice(at, at + 2), 16) * (1 - amount) +
				Number.parseInt(to.slice(at, at + 2), 16) * amount,
		)
			.toString(16)
			.padStart(2, '0');
	return `#${part(1)}${part(3)}${part(5)}`;
}

const WHITE = '#ffffff';
/** The page around the card (`color-paper`): the footer links sit on it. */
const PAGE = '#f6f6fa';
const NEAR_BLACK = '#18181b';
/**
 * The `card` ground of dark mode, as the theme's default
 * `color-card-dark: oklch(0.208 0.042 265.755)` renders (`modern.spec.ts`
 * checks the built mail still paints it). A project's own `#rrggbb`
 * `color-card-dark` is passed to `brandColorTokens` instead.
 */
export const DEFAULT_DARK_CARD = '#0f172b';
const AA = 4.5;

/** White or near-black text on `ground`: whichever reads better, so AA. */
export function textOn(ground: string): string {
	return contrast(WHITE, ground) >= contrast(NEAR_BLACK, ground)
		? WHITE
		: NEAR_BLACK;
}

/** `color` pulled toward `toward` until it reaches AA on `ground`. */
function reach(color: string, toward: string, ground: string): string {
	let out = color;
	for (let step = 0; contrast(out, ground) < AA && step <= 20; step++) {
		out = mix(color, toward, step / 20);
	}
	return out;
}

/**
 * The theme tokens a brand colour sets: the primary (the button's ground)
 * with the text on it, and the inline link's colour in light and in dark,
 * each at AA on the card and the page it sits on.
 */
export function brandColorTokens(
	color: string,
	darkCard: string = DEFAULT_DARK_CARD,
): Record<string, string> {
	const brand = color.toLowerCase();
	// A mid-tone brand colour (`#6366f1`: 4.47:1 with white, 3.9:1 with
	// near-black) fits neither text: the button's ground is darkened to the
	// first step white reads on at AA.
	let c = brand;
	for (
		let step = 1;
		textOn(c) === WHITE
			? contrast(WHITE, c) < AA
			: contrast(NEAR_BLACK, c) < AA;
		step++
	) {
		c = mix(brand, '#000000', step / 40);
		if (step > 40) break;
	}
	const link = reach(brand, '#000000', PAGE);
	const linkDark = reach(brand, WHITE, darkCard);
	return {
		'color-primary': c,
		'color-primary-foreground': textOn(c),
		'color-link': link,
		'color-link-dark': linkDark,
		// The hover tint: the link's colour at 10% over its card.
		'color-link-10': mix(WHITE, link, 0.1),
		'color-link-10-dark': mix(darkCard, linkDark, 0.1),
	};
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
