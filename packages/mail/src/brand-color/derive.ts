/**
 * The ladder of 26 tokens a brand colour sets, each reached at AA where it is
 * text or a link. No dependency, no Node built-in.
 */
import {
	AA,
	BLACK,
	contrast,
	LARGE,
	mix,
	pull,
	textOn,
	WHITE,
} from './contrast';
import { mixOklabBlack } from './oklab';

export { contrast };

/** The grounds the colours are reached on, all `#rrggbb`. */
export interface BrandGrounds {
	/** The page's `color-background`. */
	readonly background: string;
	/** The card's `color-card`. */
	readonly card: string;
	/** `color-background-dark`. */
	readonly backgroundDark: string;
	/** `color-card-dark`. */
	readonly cardDark: string;
}

/**
 * The theme's own grounds, as it renders them: `oklch(1 0 0)` is white,
 * `oklch(0.14 0.036 258.53)` is `#020918`, `oklch(0.208 0.042 265.755)` is
 * `#0f172b`. A spec in `@softistx/mail-ui` checks a built mail still paints
 * them.
 */
export const DEFAULT_GROUNDS: BrandGrounds = Object.freeze({
	background: '#ffffff',
	card: '#ffffff',
	backgroundDark: '#020918',
	cardDark: '#0f172b',
});

/** The 26 theme tokens a brand colour sets, in a fixed order (slot `i` is `#f10d` + `10 + i`). */
export const BRAND_COLOR_TOKENS = [
	'color-primary',
	'color-primary-foreground',
	'color-primary-text',
	'color-primary-hover',
	'color-paper',
	'color-primary-5',
	'color-primary-10',
	'color-primary-15',
	'color-primary-20',
	'color-primary-25',
	'color-primary-40',
	'color-primary-50',
	'color-primary-90',
	'color-link',
	'color-link-10',
	'color-primary-dark',
	'color-primary-foreground-dark',
	'color-primary-text-dark',
	'color-paper-dark',
	'color-primary-15-dark',
	'color-primary-20-dark',
	'color-primary-40-dark',
	'color-primary-50-dark',
	'color-primary-90-dark',
	'color-link-dark',
	'color-link-10-dark',
] as const;

export type BrandColorToken = (typeof BRAND_COLOR_TOKENS)[number];

/** `#rrggbb`, in either case: the only form a brand colour is taken in. */
export function isBrandColor(value: unknown): value is string {
	return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

const TINTS = [5, 10, 15, 20, 25, 40, 50, 90] as const;
const DARK_TINTS = [15, 20, 40, 50, 90] as const;
/** What a dark link is lifted to when the grounds allow it: it must not read as the muted captions. */
const LINK_DARK_PREFERRED = 7;
/**
 * A brand with no usable hue (near-black, grey) has a link that only its
 * lightness tells from the muted captions (`#cbd5e1`, about 12:1 on the dark
 * card): it is lifted to 13:1 on the dark card (lighter than the captions) when it can.
 */
const LINK_DARK_NEUTRAL = 13;
const NEUTRAL_CHROMA = 24;

/** The spread between the largest and the smallest channel of a `#rrggbb`. */
const chroma = (hex: string): number => {
	const ch = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
	return Math.max(...ch) - Math.min(...ch);
};

/** Whether `c` reaches the contrast `bar` on every one of `grounds`. */
const reads = (c: string, grounds: readonly string[], bar: number): boolean =>
	grounds.every((g) => contrast(c, g) >= bar);

const normalized = (grounds: Partial<BrandGrounds>): BrandGrounds => {
	const g: BrandGrounds = { ...DEFAULT_GROUNDS, ...grounds };
	for (const [name, ground] of Object.entries(g)) {
		if (!isBrandColor(ground)) {
			throw new TypeError(
				`brandColors: grounds.${name} must be a colour as #rrggbb`,
			);
		}
	}
	return {
		background: g.background.toLowerCase(),
		card: g.card.toLowerCase(),
		backgroundDark: g.backgroundDark.toLowerCase(),
		cardDark: g.cardDark.toLowerCase(),
	};
};

/** The light side: the button, its text, the tints, the paper, the link. */
function lightLadder(brand: string, g: BrandGrounds): Record<string, string> {
	// A mid-tone brand colour (`#6366f1`: 4.47:1 with white, 3.9:1 with
	// near-black) fits neither text: the button's ground is darkened to the
	// first step white reads on at AA, on the ground and on its hover.
	const readable = (c: string) => {
		const text = textOn(c);
		return reads(text, [c, mixOklabBlack(c, 0.9)], AA);
	};
	const primary = pull(brand, BLACK, readable, 40);
	const paper = mix(g.background, primary, 0.05);
	const tint15 = mix(g.background, primary, 0.15);
	const link = pull(brand, BLACK, (c) => reads(c, [g.card, paper], AA), 20);
	// The label of a tonal or outlined button: the colour 90% with black,
	// pulled on to AA on the card, the paper and the 15% tint it sits on.
	const text = pull(
		mixOklabBlack(primary, 0.9),
		BLACK,
		(c) => reads(c, [g.card, paper, tint15], AA),
		100,
	);
	const out: Record<string, string> = {
		'color-primary': primary,
		'color-primary-foreground': textOn(primary),
		'color-primary-text': text,
		'color-primary-hover': mixOklabBlack(primary, 0.9),
		'color-paper': paper,
		'color-link': link,
		'color-link-10': mix(g.card, link, 0.1),
	};
	for (const pct of TINTS) {
		out[`color-primary-${pct}`] = mix(g.background, primary, pct / 100);
	}
	return out;
}

/** The dark side: the lifted button, its text, the dark tints, the dark paper, the dark link. */
function darkLadder(
	brand: string,
	primary: string,
	g: BrandGrounds,
): Record<string, string> {
	const readable = (c: string) => reads(textOn(c), [c], AA);
	// The dark button's ground: the light one, lifted until it stands out from
	// the dark card (3:1) and its text still reads (AA).
	const primaryDark = pull(
		primary,
		WHITE,
		(c) => contrast(c, g.cardDark) >= LARGE && readable(c),
		100,
	);
	const paperDark = mix(g.backgroundDark, primary, 0.05);
	const tint15 = mix(g.backgroundDark, primaryDark, 0.15);
	const textGrounds = [g.cardDark, paperDark, tint15];
	const lift = (
		from: string,
		bars: readonly number[],
		grounds: readonly string[],
	) => {
		let out = from;
		for (const bar of bars) {
			out = pull(from, WHITE, (c) => reads(c, grounds, bar), 100);
			if (reads(out, grounds, bar)) break;
		}
		return out;
	};
	const bars =
		chroma(brand) < NEUTRAL_CHROMA
			? [LINK_DARK_NEUTRAL, LINK_DARK_PREFERRED, AA]
			: [LINK_DARK_PREFERRED, AA];
	const linkDark = lift(brand, bars, [g.cardDark, paperDark]);
	const out: Record<string, string> = {
		'color-primary-dark': primaryDark,
		'color-primary-foreground-dark': textOn(primaryDark),
		'color-primary-text-dark': lift(primaryDark, bars, textGrounds),
		'color-paper-dark': paperDark,
		'color-link-dark': linkDark,
		'color-link-10-dark': mix(g.cardDark, linkDark, 0.1),
	};
	for (const pct of DARK_TINTS) {
		out[`color-primary-${pct}-dark`] = mix(
			g.backgroundDark,
			primaryDark,
			pct / 100,
		);
	}
	return out;
}

/**
 * Every token a brand colour sets, as lowercase `#rrggbb`, each text colour
 * and link reached at AA on the grounds it sits on:
 *
 * - light: the button's ground (darkened until its text reads on it and on
 *   its hover), the text on it, the label colour (on the card, the paper and
 *   the 15% tint), the tints, the paper, the link and its hover tint;
 * - dark: the button's ground lifted to 3:1 on the dark card, the text on it,
 *   the label colour and the link (7:1 on the dark card when the grounds
 *   allow it, AA otherwise), the tints over the dark background, the paper.
 *
 * Throws a `TypeError` for a colour that is not `#rrggbb` and, unless
 * `options.strict` is `false`, for grounds on which AA cannot be reached (a
 * build keeps its best effort; `recolor` and the at-send build refuse).
 */
export function brandColors(
	color: string,
	grounds: Partial<BrandGrounds> = {},
	options: { readonly strict?: boolean } = {},
): Readonly<Record<BrandColorToken, string>> {
	if (!isBrandColor(color)) {
		throw new TypeError('brandColors: color must be a colour as #rrggbb');
	}
	const g = normalized(grounds);
	const brand = color.toLowerCase();
	const light = lightLadder(brand, g);
	const out = {
		...light,
		...darkLadder(brand, light['color-primary'] as string, g),
	};
	const unread = BRAND_COLOR_TOKENS.some((token) => out[token] === undefined);
	const checks = [
		reads(
			out['color-link'] as string,
			[g.card, out['color-paper'] as string],
			AA,
		),
		reads(
			out['color-primary-text'] as string,
			[g.card, out['color-paper'] as string, out['color-primary-15'] as string],
			AA,
		),
		reads(
			out['color-link-dark'] as string,
			[g.cardDark, out['color-paper-dark'] as string],
			AA,
		),
		reads(
			out['color-primary-text-dark'] as string,
			[
				g.cardDark,
				out['color-paper-dark'] as string,
				out['color-primary-15-dark'] as string,
			],
			AA,
		),
		contrast(out['color-primary-dark'] as string, g.cardDark) >= LARGE,
		reads(
			out['color-primary-foreground-dark'] as string,
			[out['color-primary-dark'] as string],
			AA,
		),
	];
	if (unread || (options.strict !== false && !checks.every(Boolean))) {
		throw new TypeError(
			'brandColors: the grounds leave no colour that reads at AA on them',
		);
	}
	return Object.freeze(
		Object.fromEntries(
			BRAND_COLOR_TOKENS.map((token) => [token, out[token] as string]),
		),
	) as Readonly<Record<BrandColorToken, string>>;
}
