import { channelAt, type Hex, toHex } from './contrast';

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
