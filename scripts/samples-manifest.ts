import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** What `send-samples.ts` reads of a build's `mail-manifest.json`. */
export interface ManifestEmail {
	readonly variables: readonly string[];
	/** Per locale, the variables a send may leave out (manifest format 2). */
	readonly defaults?: Readonly<
		Record<string, Readonly<Record<string, string>>>
	>;
}

export interface Manifest {
	readonly locales: readonly string[];
	readonly emails: Readonly<Record<string, ManifestEmail>>;
}

export function readManifest(dir: string): Manifest {
	return JSON.parse(readFileSync(join(dir, 'mail-manifest.json'), 'utf8'));
}
