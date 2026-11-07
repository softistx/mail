/**
 * WCAG contrast, the sRGB mix of the theme's `color-mix`, and the search that
 * pulls a colour toward black or white until it reads. No dependency.
 */

/** A colour as `#rrggbb`, lowercase. */
export type Hex = string;

export const channelAt = (hex: string, at: number): number =>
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

export const toHex = (r: number, g: number, b: number): Hex =>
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

export const WHITE = '#ffffff';
export const BLACK = '#000000';
export const NEAR_BLACK = '#18181b';
export const AA = 4.5;
export const LARGE = 3;

/** White or near-black text on `ground`: whichever reads better, so AA. */
export function textOn(ground: string): string {
	return contrast(WHITE, ground) >= contrast(NEAR_BLACK, ground)
		? WHITE
		: NEAR_BLACK;
}

/** `color` pulled toward `toward`, in steps of 1/`steps`, until `ok` holds. */
export function pull(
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
