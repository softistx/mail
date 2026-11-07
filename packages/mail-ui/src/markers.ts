/**
 * A formatter wraps a long line at a space, and the space inside an
 * `<NxOptional>` marker is one: `<!--nx:end\nlogoUrl-->`. Minify
 * (`html-crush`'s `lineLengthLimit`) and prettify (`oxfmt`'s `printWidth`)
 * both do it. The marker grammar is exact bytes, so `ui()` writes each marker
 * back on one line once the build's transformers are done.
 */
const BROKEN_MARKER =
	/<!--\s*(nx:(?:if|unless|end))\s+([a-z][a-zA-Z0-9]*)\s*-->/g;

/** Puts every `nx:` marker back to `<!--nx:KIND NAME-->`, on one line. */
export function restoreMarkers(html: string): string {
	return html.replace(BROKEN_MARKER, '<!--$1 $2-->');
}
