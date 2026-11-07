/**
 * `@softistx/mail/brand-color` — recolouring a prebuilt e-mail at send time.
 * A mail built with `brand.color: BRAND_COLOR_AT_SEND` (`@softistx/mail-ui`)
 * holds reserved colour slots; `recolor` fills them with one `#rrggbb`. No
 * dependency and no Node built-in: it runs anywhere.
 *
 * ```ts
 * import { recolor } from '@softistx/mail/brand-color';
 * const html = recolor(builtHtml, '#0f766e');
 * ```
 */
export {
	BRAND_COLOR_TOKENS,
	type BrandColorToken,
	type BrandGrounds,
	brandColors,
	contrast,
	DEFAULT_GROUNDS,
	isBrandColor,
} from './derive';
export { colorMarker, colorSlots, fillSlots, recolor } from './slots';
