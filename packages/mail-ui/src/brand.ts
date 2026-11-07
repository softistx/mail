import { isBrandColor } from '@softistx/mail/brand-color';
import { isWholePlaceholder } from './placeholder';
import type { Brand } from './plugin';

/**
 * `brand.color` for a mail built once and coloured at send time:
 * `recolor(html, '#rrggbb')` from `@softistx/mail/brand-color` fills the
 * colour slots the build left (docs/guide/plugin.md).
 */
export const BRAND_COLOR_AT_SEND = 'at-send';

/** The checks `ui()` makes of its `brand` option: a bad one is a `TypeError`. */
export const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isAbsoluteUrl = (value: unknown): value is string =>
	typeof value === 'string' && /^https?:\/\/\S+$/.test(value);

const isPlaceholder = isWholePlaceholder;

const isMailto = (value: unknown): value is string =>
	typeof value === 'string' && /^mailto:\S+$/.test(value);

export function checkBrand(brand: unknown): asserts brand is Brand {
	if (!isObject(brand)) {
		throw new TypeError(
			"ui: brand must be an object, as { name: 'Acme', url: 'https://acme.example' }",
		);
	}
	if (typeof brand.name !== 'string' || brand.name.trim() === '') {
		throw new TypeError('ui: brand.name must be the name the e-mails show');
	}
	if (brand.url !== undefined && !isAbsoluteUrl(brand.url)) {
		throw new TypeError('ui: brand.url must be an absolute http(s) URL');
	}
	if (
		brand.supportUrl !== undefined &&
		!isAbsoluteUrl(brand.supportUrl) &&
		!isMailto(brand.supportUrl) &&
		!isPlaceholder(brand.supportUrl)
	) {
		throw new TypeError(
			'ui: brand.supportUrl must be an absolute http(s) URL, a mailto: address or one {{ placeholder }}',
		);
	}
	if (
		brand.color !== undefined &&
		brand.color !== BRAND_COLOR_AT_SEND &&
		!isBrandColor(brand.color)
	) {
		throw new TypeError(
			'ui: brand.color must be a colour as #rrggbb, or BRAND_COLOR_AT_SEND',
		);
	}
	const { logo } = brand;
	if (logo === undefined) return;
	if (
		!isObject(logo) ||
		!(isAbsoluteUrl(logo.src) || isPlaceholder(logo.src))
	) {
		throw new TypeError(
			'ui: brand.logo.src must be an absolute http(s) URL or one {{ placeholder }} — a mail client loads nothing relative',
		);
	}
	if (
		logo.width !== undefined &&
		(typeof logo.width !== 'number' ||
			!Number.isInteger(logo.width) ||
			logo.width <= 0)
	) {
		throw new TypeError('ui: brand.logo.width must be a width in pixels');
	}
	if (
		logo.height !== undefined &&
		(typeof logo.height !== 'number' ||
			!Number.isInteger(logo.height) ||
			logo.height < 1 ||
			logo.height > 32)
	) {
		throw new TypeError(
			'ui: brand.logo.height must be a height in pixels from 1 to 32',
		);
	}
	if (logo.alt !== undefined && typeof logo.alt !== 'string') {
		throw new TypeError('ui: brand.logo.alt must be a string');
	}
	if (logo.darkSrc !== undefined && isPlaceholder(logo.src)) {
		throw new TypeError(
			'ui: brand.logo.darkSrc cannot go with a {{ placeholder }} brand.logo.src — an optional logo has one image',
		);
	}
	if (logo.darkSrc !== undefined && !isAbsoluteUrl(logo.darkSrc)) {
		throw new TypeError(
			'ui: brand.logo.darkSrc must be an absolute http(s) URL — a mail client loads nothing relative',
		);
	}
}
