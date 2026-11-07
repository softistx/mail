/**
 * The colour maths behind a brand colour: WCAG contrast, the two mixes the
 * theme uses (`color-mix` in sRGB and in Oklab), and the ladder of 26 tokens a
 * brand colour sets. No dependency, no Node built-in.
 */

/** A colour as `#rrggbb`, lowercase. */
type Hex = string;

const channelAt = (hex: string, at: number): number =>
	Number.parseInt(hex.slice(at, at + 2), 16);

/** WCAG relative luminance of a `#rrggbb` colour. */
function luminance(hex: string): number {
	const channel = (at: number) => {
		const v = channelAt(hex, at) / 255;
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** The WCAG contrast ratio between two `#rrggbb` colours. */
export function contrast(a: string, b: string): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return ((hi as number) + 0.05) / ((lo as number) + 0.05);
}

const toHex = (r: number, g: number, b: number): Hex =>
	`#${[r, g, b]
		.map((v) =>
			Math.min(255, Math.max(0, Math.round(v)))
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')}`;

/**
 * `from` mixed with `to` by `amount` (0 to 1) in sRGB: what
 * `color-mix(in srgb, to amount, from)` gives, as `#rrggbb`. The arithmetic is
 * single-precision, as lightningcss's (Maizzle's minifier) is, so a half-way
 * channel rounds the way a build rounds it; a spec compares the two.
 */
export function mix(from: string, to: string, amount: number): Hex {
	const f = Math.fround;
	const a = f(amount);
	const rest = f(1 - a);
	const part = (at: number) =>
		f(
			f(
				f(f(channelAt(to, at) / 255) * a) +
					f(f(channelAt(from, at) / 255) * rest),
			) * 255,
		);
	return toHex(part(1), part(3), part(5));
}

const toLinear = (v: number): number =>
	v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const fromLinear = (v: number): number =>
	v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;

type Rgb = readonly [number, number, number];

/** Linear-light sRGB of an Oklab colour (unclamped). */
function oklabToLinear(L: number, a: number, b: number): Rgb {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	];
}

const clip01 = (v: number): number => Math.min(1, Math.max(0, v));
const inGamut = (rgb: Rgb): boolean =>
	rgb.every((v) => v >= -0.000001 && v <= 1.000001);
const toOklab = (lin: Rgb): Rgb => {
	const l = Math.cbrt(
		0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2],
	);
	const m = Math.cbrt(
		0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2],
	);
	const s = Math.cbrt(
		0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2],
	);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
};

/** The CSS Color 4 gamut mapping into sRGB: chroma reduced in OKLCH until the clip is within a just-noticeable difference. */
function mapToSrgb(L: number, a: number, b: number): Rgb {
	const Jnd = 0.02;
	const Eps = 0.0001;
	const direct = oklabToLinear(L, a, b);
	if (inGamut(direct)) return direct;
	if (L >= 1) return [1, 1, 1];
	if (L <= 0) return [0, 0, 0];
	const chroma = Math.hypot(a, b);
	const hue = Math.atan2(b, a);
	const at = (c: number) =>
		oklabToLinear(L, c * Math.cos(hue), c * Math.sin(hue));
	const clipped = (rgb: Rgb): Rgb => [
		clip01(rgb[0]),
		clip01(rgb[1]),
		clip01(rgb[2]),
	];
	const delta = (x: Rgb, y: Rgb) => {
		const p = toOklab(x);
		const q = toOklab(y);
		return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
	};
	let current = clipped(direct);
	if (delta(current, direct) < Jnd) return current;
	let min = 0;
	let max = chroma;
	let minInside = true;
	while (max - min > Eps) {
		const c = (min + max) / 2;
		const candidate = at(c);
		if (minInside && inGamut(candidate)) {
			min = c;
			continue;
		}
		current = clipped(candidate);
		const e = delta(current, candidate);
		if (e < Jnd) {
			if (Jnd - e < Eps) return current;
			minInside = false;
			min = c;
		} else {
			max = c;
		}
	}
	return current;
}

/**
 * `color` mixed with black, `amount` of it kept (0 to 1), in Oklab: what
 * `color-mix(in oklab, color 90%, black)` gives, as `#rrggbb`. lightningcss
 * scales the lightness only: black carries no chroma, so the mix keeps the
 * colour's own `a` and `b`. A result outside sRGB is gamut-mapped, as it does.
 */
export function mixOklabBlack(color: string, amount: number): Hex {
	const lin = [1, 3, 5].map((at) =>
		toLinear(channelAt(color, at) / 255),
	) as unknown as Rgb;
	const [L, a, b] = toOklab(lin);
	const out = mapToSrgb(L * amount, a, b);
	return toHex(
		fromLinear(clip01(out[0])) * 255,
		fromLinear(clip01(out[1])) * 255,
		fromLinear(clip01(out[2])) * 255,
	);
}

const WHITE = '#ffffff';
const BLACK = '#000000';
const NEAR_BLACK = '#18181b';
const AA = 4.5;
const LARGE = 3;

/** White or near-black text on `ground`: whichever reads better, so AA. */
export function textOn(ground: string): string {
	return contrast(WHITE, ground) >= contrast(NEAR_BLACK, ground)
		? WHITE
		: NEAR_BLACK;
}

/** `color` pulled toward `toward`, in steps of 1/`steps`, until `ok` holds. */
function pull(
	color: string,
	toward: string,
	ok: (candidate: string) => boolean,
	steps: number,
): Hex {
	let out = color;
	for (let step = 0; !ok(out) && step <= steps; step++) {
		out = mix(color, toward, step / steps);
	}
	return out;
}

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

/**
 * Every token a brand colour sets, as lowercase `#rrggbb`:
 *
 * - the button's ground, darkened to the first step its text reads on at AA,
 *   the text on it, the label and hover colours, the page `paper`, and the
 *   tints over the page background;
 * - the inline link, reached at AA on the card and on the paper, and its hover
 *   tint over the card;
 * - the dark side: the button's ground lifted to 3:1 on the dark card, the text
 *   on it, the tints over the dark background, the dark paper, and the dark link
 *   reached at AA on the dark card and the dark paper.
 *
 * Throws a `TypeError` for a colour that is not `#rrggbb` and for grounds on
 * which AA cannot be reached.
 */
export function brandColors(
	color: string,
	grounds: Partial<BrandGrounds> = {},
): Readonly<Record<BrandColorToken, string>> {
	if (!isBrandColor(color)) {
		throw new TypeError('brandColors: color must be a colour as #rrggbb');
	}
	const g: BrandGrounds = { ...DEFAULT_GROUNDS, ...grounds };
	for (const [name, ground] of Object.entries(g)) {
		if (!isBrandColor(ground)) {
			throw new TypeError(
				`brandColors: grounds.${name} must be a colour as #rrggbb`,
			);
		}
	}
	const norm: BrandGrounds = {
		background: g.background.toLowerCase(),
		card: g.card.toLowerCase(),
		backgroundDark: g.backgroundDark.toLowerCase(),
		cardDark: g.cardDark.toLowerCase(),
	};
	const brand = color.toLowerCase();

	// A mid-tone brand colour (`#6366f1`: 4.47:1 with white, 3.9:1 with
	// near-black) fits neither text: the button's ground is darkened to the
	// first step white reads on at AA.
	const readable = (c: string) => contrast(textOn(c), c) >= AA;
	const primary = pull(brand, BLACK, readable, 40);
	const paper = mix(norm.background, primary, 0.05);
	const paperDark = mix(norm.backgroundDark, primary, 0.05);

	const link = pull(
		brand,
		BLACK,
		(c) => contrast(c, norm.card) >= AA && contrast(c, paper) >= AA,
		20,
	);
	const linkDark = pull(
		brand,
		WHITE,
		(c) => contrast(c, norm.cardDark) >= AA && contrast(c, paperDark) >= AA,
		20,
	);
	// The dark button's ground: the light one, lifted until it stands out from
	// the dark card (3:1) and its text still reads (AA).
	const primaryDark = pull(
		primary,
		WHITE,
		(c) => contrast(c, norm.cardDark) >= LARGE && readable(c),
		100,
	);
	if (
		contrast(link, norm.card) < AA ||
		contrast(link, paper) < AA ||
		contrast(linkDark, norm.cardDark) < AA ||
		contrast(linkDark, paperDark) < AA ||
		contrast(primaryDark, norm.cardDark) < LARGE ||
		!readable(primaryDark)
	) {
		throw new TypeError(
			'brandColors: the grounds leave no colour that reads at AA on them',
		);
	}

	const out: Record<string, string> = {
		'color-primary': primary,
		'color-primary-foreground': textOn(primary),
		'color-primary-text': mixOklabBlack(primary, 0.9),
		'color-primary-hover': mixOklabBlack(primary, 0.9),
		'color-paper': paper,
		'color-link': link,
		'color-link-10': mix(norm.card, link, 0.1),
		'color-primary-dark': primaryDark,
		'color-primary-foreground-dark': textOn(primaryDark),
		'color-primary-text-dark': primaryDark,
		'color-paper-dark': paperDark,
		'color-link-dark': linkDark,
		'color-link-10-dark': mix(norm.cardDark, linkDark, 0.1),
	};
	for (const pct of TINTS) {
		out[`color-primary-${pct}`] = mix(norm.background, primary, pct / 100);
	}
	for (const pct of DARK_TINTS) {
		out[`color-primary-${pct}-dark`] = mix(
			norm.backgroundDark,
			primaryDark,
			pct / 100,
		);
	}
	return Object.freeze(
		Object.fromEntries(
			BRAND_COLOR_TOKENS.map((token) => [token, out[token] as string]),
		),
	) as Readonly<Record<BrandColorToken, string>>;
}
