/**
 * `theme.css`, the file the package ships and `themeCss` reads, is these
 * sources in this order, a blank line between two. It is committed, so that the
 * workspace reads it before any build: after changing a source, run
 * `bun run theme` and commit both. `src/theme-sources.spec.ts` fails otherwise.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const SOURCES = ['tokens.css', 'dark.css', 'ogsc.css'];

export const concatTheme = (): string =>
	SOURCES.map((file) =>
		readFileSync(new URL(file, import.meta.url), 'utf8'),
	).join('\n');

if (import.meta.main) {
	writeFileSync(new URL('../theme.css', import.meta.url), concatTheme());
}
