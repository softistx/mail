import {
	BRAND_COLOR_TOKENS,
	type BrandColorToken,
	type BrandGrounds,
	brandColors,
	colorMarker,
	colorSlots,
	DEFAULT_GROUNDS,
	fillSlots,
} from '@softistx/mail/brand-color';
import { BRAND_COLOR_AT_SEND } from './brand';
import { brandColorTokens, groundsOf } from './color';
import type { Brand, UiOptions } from './plugin';

/** The reserved colours of a colour slot: `#f10d10`…, which a theme value never uses. */
const RESERVED = /#f10d[0-9a-f]{2}/i;

/** How a build treats `brand.color`: the colour slots, filled now or left for `recolor`. */
export type ColorPlan =
	| { readonly kind: 'none' }
	| { readonly kind: 'legacy' }
	| {
			readonly kind: 'fill';
			readonly colors: Readonly<Record<BrandColorToken, string>>;
	  }
	| { readonly kind: 'at-send'; readonly marker: string };

const SLOT_TOKENS: ReadonlySet<string> = new Set(BRAND_COLOR_TOKENS);

/** Colours that probe a grounds set: a colour pulls toward black or white, so these reach the extremes. */
const PROBES = ['#000000', '#808080', '#ffffff'] as const;

/**
 * What `brand.color` does with `theme`. A `#rrggbb` colour goes through the
 * colour slots (filled by the build) unless the theme overrides a slot token
 * or sets a ground that is not `#rrggbb`: it then keeps the tokens of
 * `brandColorTokens`, the theme winning token by token. At send time the
 * slots are the only way, so those two cases are refused, and so are grounds
 * on which AA cannot be reached (probed here, not at the first send).
 */
export function colorPlan(brand: Brand, theme: UiOptions['theme']): ColorPlan {
	if (brand.color === undefined) return { kind: 'none' };
	const { grounds, unknown } = groundsOf(theme);
	const atSend = brand.color === BRAND_COLOR_AT_SEND;
	if (atSend) {
		if (theme !== undefined && Object.hasOwn(theme, 'color-primary')) {
			throw new TypeError(
				'ui: theme.color-primary cannot be set with brand.color at send time — the colour sets it',
			);
		}
		if (unknown !== undefined) {
			throw new TypeError(
				`ui: theme.${unknown} must be #rrggbb with brand.color at send time — the colours are reached on it`,
			);
		}
	}
	for (const [token, value] of Object.entries(theme ?? {})) {
		if (RESERVED.test(value)) {
			throw new TypeError(
				`ui: theme.${token} uses a #f10d.. colour, which a brand colour reserves for its slots`,
			);
		}
	}
	if (atSend) {
		const full: BrandGrounds = { ...DEFAULT_GROUNDS, ...grounds };
		try {
			for (const probe of PROBES) brandColors(probe, full);
		} catch {
			throw new TypeError(
				'ui: theme grounds leave no colour that reads at AA on them with brand.color at send time — change color-background, color-card, color-background-dark or color-card-dark',
			);
		}
		return { kind: 'at-send', marker: colorMarker(full) };
	}
	const overrides = Object.keys(theme ?? {}).some((t) => SLOT_TOKENS.has(t));
	if (overrides || unknown !== undefined) return { kind: 'legacy' };
	return {
		kind: 'fill',
		colors: brandColors(brand.color, grounds, { strict: false }),
	};
}

/**
 * The tokens `themeCss` gets: those the brand colour sets, then the
 * project's own `theme`, which wins token by token. A brand colour set
 * through the colour slots sets the slots' reserved colours instead of its
 * own, for the build to fill.
 */
export function themeWithBrand(
	brand: Brand,
	theme: UiOptions['theme'],
): Record<string, string> {
	const plan = colorPlan(brand, theme);
	if (plan.kind === 'none') return { ...theme };
	if (plan.kind === 'legacy') {
		return {
			...brandColorTokens(brand.color as string, groundsOf(theme).grounds),
			...theme,
		};
	}
	return { ...colorSlots(), ...theme };
}

/** Writes the colour marker or fills the slots of a built page. */
export function finishColors(html: string, plan: ColorPlan): string {
	if (plan.kind === 'fill') return fillSlots(html, plan.colors);
	if (plan.kind !== 'at-send') return html;
	if (!html.includes('</head>')) {
		throw new Error(
			'ui: brand.color at send time needs a </head> to hold its marker — the page has none',
		);
	}
	return html.replace('</head>', `${plan.marker}</head>`);
}
