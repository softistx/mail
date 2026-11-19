import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Where the repository's docs load their pictures from: raw files on
 * `develop`, so GitHub shows the latest. On npm, a package's page must show
 * the pictures of the version it describes instead.
 */
export const DEVELOP_FILES =
	'https://raw.githubusercontent.com/softistx/nxgt-mail/refs/heads/develop/';

/**
 * `text` with every link to a raw file on `develop` pinned to the release
 * tag `<name>@<version>`.
 */
export function pinDocs(text: string, name: string, version: string): string {
	return text.replaceAll(
		DEVELOP_FILES,
		`https://raw.githubusercontent.com/softistx/nxgt-mail/refs/tags/${name}@${version}/`,
	);
}

/**
 * Pins the README and the `docs/` of the package in `dir` to its release
 * tag, and answers a function that puts them back as they were.
 */
export async function pinPackageDocs(
	dir: string,
	name: string,
	version: string,
): Promise<() => Promise<void>> {
	const files = [
		'README.md',
		...new Bun.Glob('docs/**/*.md').scanSync({ cwd: dir }),
	];
	const originals = new Map<string, string>();
	for (const rel of files) {
		const path = join(dir, rel);
		const text = await readFile(path, 'utf8').catch(() => null);
		if (text === null) continue;
		const pinned = pinDocs(text, name, version);
		if (pinned === text) continue;
		originals.set(path, text);
		await writeFile(path, pinned);
	}
	return async () => {
		for (const [path, text] of originals) await writeFile(path, text);
	};
}
