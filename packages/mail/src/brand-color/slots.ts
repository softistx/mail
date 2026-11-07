import {
	BRAND_COLOR_TOKENS,
	type BrandColorToken,
	type BrandGrounds,
	brandColors,
	isBrandColor,
} from './derive';

/**
 * The newest marker format this version reads and writes. A marker is a
 * contract across versions (AGENTS.md): readers keep every older format.
 */
export const COLOR_MARKER_FORMAT = 1;

/** The sentinel family: `#f10d10` to `#f10d29`, one per token. */
const FAMILY = '#f10d';
const SENTINEL = /#f10d[0-9a-f]{2}/g;
const MARKER = /<!--nx:brand-colors (\d+)([^>]*?)-->/;

/** The sentinel of slot `index`: 7 characters, which a CSS minifier leaves as is. */
const sentinelAt = (index: number): string =>
	`${FAMILY}${(0x10 + index).toString(16)}`;

/**
 * The reserved colour each token is built with: `#f10d10` for the first,
 * `#f10d11` for the second, … A build fills them with {@link fillSlots}.
 */
export function colorSlots(): Readonly<Record<BrandColorToken, string>> {
	return Object.freeze(
		Object.fromEntries(
			BRAND_COLOR_TOKENS.map((token, i) => [token, sentinelAt(i)]),
		),
	) as Readonly<Record<BrandColorToken, string>>;
}

/**
 * Writes `colors` over every sentinel of `html`, in one pass, so a value is
 * never read as a sentinel. Throws when one is left.
 */
export function fillSlots(
	html: string,
	colors: Readonly<Record<BrandColorToken, string>>,
): string {
	const out = html.replace(SENTINEL, (found) => {
		const index = Number.parseInt(found.slice(FAMILY.length), 16) - 0x10;
		const token = BRAND_COLOR_TOKENS[index];
		return token === undefined ? found : (colors[token] as string);
	});
	if (new RegExp(SENTINEL.source).test(out)) {
		throw new Error(
			'recolor: a reserved colour slot is left in the HTML — it holds a #f10d colour that is not one of the 26 slots',
		);
	}
	return out;
}

const GROUND_KEYS = [
	'background',
	'card',
	'backgroundDark',
	'cardDark',
] as const;

/** The marker a build leaves for {@link recolor}: the grounds the colours are reached on. */
export function colorMarker(grounds: BrandGrounds): string {
	return `<!--nx:brand-colors ${COLOR_MARKER_FORMAT} ${GROUND_KEYS.map((k) => grounds[k].toLowerCase()).join(' ')}-->`;
}

/** The grounds a marker records, after its format is checked. */
function groundsOf(marker: RegExpMatchArray): BrandGrounds {
	const version = Number(marker[1]);
	if (version > COLOR_MARKER_FORMAT) {
		throw new Error(
			`recolor: the HTML was built with brand colour format ${version}, this version reads up to ${COLOR_MARKER_FORMAT} — update @softistx/mail`,
		);
	}
	const values = (marker[2] as string).trim().split(/\s+/);
	if (values.length !== GROUND_KEYS.length || !values.every(isBrandColor)) {
		throw new Error('recolor: the brand colour marker is malformed');
	}
	return Object.fromEntries(
		GROUND_KEYS.map((k, i) => [k, values[i]]),
	) as unknown as BrandGrounds;
}

/**
 * A mail built with `brand.color: BRAND_COLOR_AT_SEND`, in `color`: the same
 * bytes as a build made with that colour. Pure and synchronous; the marker is
 * removed, so the result cannot be recoloured again.
 */
export function recolor(html: string, color: string): string {
	if (!isBrandColor(color)) {
		throw new TypeError('recolor: color must be a colour as #rrggbb');
	}
	const marker = MARKER.exec(html);
	if (marker === null) {
		throw new Error(
			'recolor: the HTML holds no brand colour marker — build it with brand.color: BRAND_COLOR_AT_SEND',
		);
	}
	const grounds = groundsOf(marker);
	const rest = html.replace(MARKER, '');
	return fillSlots(rest, brandColors(color, grounds));
}
