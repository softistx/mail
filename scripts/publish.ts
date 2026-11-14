#!/usr/bin/env bun
/**
 * Publishes every package whose current version is not on the registry yet,
 * in dependency order, with `bun publish`.
 *
 * This exists instead of `changeset publish` because Changesets shells out to
 * `npm publish`, and Bun is the package manager for this repository: the
 * lockfile is `bun.lock`, `bun pm pack` is what rewrites `workspace:*` into a
 * real version, and `verify:artifacts` reproduces a Bun install specifically.
 * Publishing with a different package manager than the one everything else is
 * verified against is how you ship an artifact nobody tested.
 *
 * `changeset version` still does the versioning and the changelogs — it is
 * pure bookkeeping and touches no registry. Only the publish step is ours.
 *
 * Output format: every published package prints `New tag: <name>@<version>`
 * (what `changesets/action@v1` parsed) and, when `$CHANGESETS_OUTPUT` is set,
 * appends one NDJSON `git-tag` event for `@v2`. Do not drop either without
 * checking the action version in `.github/workflows/release.yml`. The action
 * then pushes that tag, so it has to *exist*. `changeset publish` creates it;
 * announcing one without creating it fails the release after every package is
 * already on the registry, which is the worst place to fail.
 *
 * Dual publish until 2026-12-14 (SteveGT96/nxgt-docker#58): every version goes
 * to npm.softistx.com first (the primary, `$NPM_REGISTRY_PUBLISH_TOKEN`), then
 * to GitHub Packages (`$GITHUB_TOKEN`). A version already on a registry is
 * skipped there only. `bun publish` takes its registry and its token from the
 * `@softistx` scope of the `bunfig.toml` of the project it runs in (neither
 * `--registry`, `--config` nor `publishConfig` moves it, and in a workspace
 * that project is the root). So the package is packed once with `bun pm pack`
 * (which rewrites `workspace:*`), and the tarball is published from an empty
 * stage directory whose bunfig names one registry; its token reaches the
 * child process through `$NPM_REGISTRY_TOKEN` only. Nothing is written to
 * `~/.npmrc` and no token touches the disk.
 */

import {
	appendFile,
	mkdir,
	mkdtemp,
	readdir,
	readFile,
	rm,
	writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { $ } from 'bun';

/** One NDJSON event `changesets/action@v2` reads from `$CHANGESETS_OUTPUT`. */
export function changesetsGitTagEvent(
	packageName: string,
	tag: string,
): string {
	return `${JSON.stringify({ type: 'git-tag', tag, packageName })}\n`;
}

export async function appendChangesetsOutput(
	outputPath: string,
	packageName: string,
	tag: string,
): Promise<void> {
	await appendFile(outputPath, changesetsGitTagEvent(packageName, tag));
}

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');

/**
 * Where the repository's docs load their pictures from: raw files on
 * `develop`, so GitHub shows the latest. On npm, a package's page must show
 * the pictures of the version it describes instead.
 */
export const DEVELOP_FILES =
	'https://raw.githubusercontent.com/softistx/nxgt-mail/refs/heads/develop/';

/**
 * `text` with every link to a raw file on `develop` pinned to the release
 * tag `<name>@<version>`, which `main` creates on the commit it publishes.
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
export type Registry = {
	name: string;
	url: string;
	/** The environment variable that holds the token reading and publishing there. */
	tokenEnv: string;
};

/** The primary first: npm.softistx.com, then GitHub Packages (until 2026-12-14). */
export const REGISTRIES: readonly Registry[] = [
	{
		name: 'npm.softistx.com',
		url: 'https://npm.softistx.com',
		tokenEnv: 'NPM_REGISTRY_PUBLISH_TOKEN',
	},
	{
		name: 'GitHub Packages',
		url: 'https://npm.pkg.github.com',
		tokenEnv: 'GITHUB_TOKEN',
	},
];

export type Pkg = {
	name: string;
	version: string;
	dir: string;
	deps: Set<string>;
};

export async function readPackages(root: string = ROOT): Promise<Pkg[]> {
	const pkgs: Pkg[] = [];
	for (const rel of [
		...new Bun.Glob('packages/*/package.json').scanSync(root),
	].sort()) {
		const m = await Bun.file(join(root, rel)).json();
		if (m.private) continue;
		const deps = new Set<string>();
		for (const field of ['dependencies', 'peerDependencies']) {
			for (const dep of Object.keys(m[field] ?? {})) {
				if (dep.startsWith('@softistx/')) deps.add(dep);
			}
		}
		pkgs.push({
			name: m.name,
			version: m.version,
			dir: join(root, rel.replace(/\/package\.json$/, '')),
			deps,
		});
	}
	return pkgs;
}

/** Dependencies first, so a consumer is never on the registry before its dependency. */
export function inDependencyOrder(pkgs: Pkg[]): Pkg[] {
	const byName = new Map(pkgs.map((p) => [p.name, p]));
	const done = new Set<string>();
	const order: Pkg[] = [];
	while (order.length < pkgs.length) {
		const ready = pkgs.filter(
			(p) =>
				!done.has(p.name) &&
				[...p.deps].every((d) => !byName.has(d) || done.has(d)),
		);
		if (ready.length === 0) {
			const stuck = pkgs.filter((p) => !done.has(p.name)).map((p) => p.name);
			throw new Error(`dependency cycle between: ${stuck.join(', ')}`);
		}
		for (const p of ready) {
			order.push(p);
			done.add(p.name);
		}
	}
	return order;
}

/**
 * Already on `registry` at this exact version? Then there is nothing to do
 * there. It reads the package's document and looks the version up. Only a 404
 * means "never published"; a 401 or 403 is a token problem and throws rather
 * than letting `bun publish` try a version that may exist.
 */
export async function isPublished(
	name: string,
	version: string,
	registry: Registry = REGISTRIES[0] as Registry,
	fetcher: typeof fetch = fetch,
): Promise<boolean> {
	const token = process.env[registry.tokenEnv];
	if (!token) {
		throw new Error(
			`${registry.tokenEnv} is unset: it authenticates the ${registry.name} reads and publishes`,
		);
	}
	const res = await fetcher(`${registry.url}/${name.replace('/', '%2F')}`, {
		headers: { authorization: `Bearer ${token}` },
	});
	if (res.status === 404) return false;
	if (!res.ok) {
		throw new Error(
			`${name}: ${registry.name} answered ${res.status} (a 401 or 403 means the token lacks access)`,
		);
	}
	const doc = (await res.json().catch(() => null)) as {
		versions?: Record<string, unknown>;
	} | null;
	return doc?.versions?.[version] !== undefined;
}

/** The bunfig a publish to `registry` runs under; its token is `$NPM_REGISTRY_TOKEN`. */
export function publishBunfig(registry: Registry): string {
	return `[install.scopes]\n"@softistx" = { url = "${registry.url}/", token = "$NPM_REGISTRY_TOKEN" }\n`;
}

/** Packs the package in `dir` into `into`; answers the tarball's path. */
async function pack(dir: string, into: string): Promise<string> {
	await mkdir(into, { recursive: true });
	const packed = await $`bun pm pack --destination ${into}`
		.cwd(dir)
		.quiet()
		.nothrow();
	const tarball = (await readdir(into)).find((f) => f.endsWith('.tgz'));
	if (packed.exitCode !== 0 || tarball === undefined) {
		throw new Error(
			`bun pm pack failed in ${dir}: ${packed.stderr.toString()}`,
		);
	}
	return join(into, tarball);
}

/** `bun publish` of `tarball` to `registry`, from `stage`; answers its output. */
async function publishTo(
	registry: Registry,
	tarball: string,
	stage: string,
): Promise<{ ok: boolean; output: string }> {
	const token = process.env[registry.tokenEnv] ?? '';
	await writeFile(
		join(stage, 'package.json'),
		'{ "name": "publish-stage", "private": true }\n',
	);
	await writeFile(join(stage, 'bunfig.toml'), publishBunfig(registry));
	const result = await $`bun publish ${tarball}`
		.cwd(stage)
		.env({ ...process.env, ['NPM_REGISTRY_TOKEN']: token })
		.quiet()
		.nothrow();
	return {
		ok: result.exitCode === 0,
		output: `${result.stdout.toString()}${result.stderr.toString()}`.replaceAll(
			token,
			'***',
		),
	};
}

async function main(): Promise<void> {
	const packages = inDependencyOrder(await readPackages());
	let published = 0;
	let failed = 0;
	const changesetsOutput = process.env.CHANGESETS_OUTPUT;

	for (const pkg of packages) {
		const todo: Registry[] = [];
		for (const registry of REGISTRIES) {
			if (await isPublished(pkg.name, pkg.version, registry)) {
				console.log(
					`  skip      ${pkg.name}@${pkg.version} on ${registry.name} (already published)`,
				);
			} else todo.push(registry);
		}
		if (todo.length === 0) continue;

		// The tarball carries the docs pinned to the tag created below; the
		// working tree gets its `develop` links back either way.
		const restore = await pinPackageDocs(pkg.dir, pkg.name, pkg.version);
		let sent = 0;
		let broken = false;
		const stage = await mkdtemp(join(tmpdir(), 'publish-'));
		try {
			const tarball = await pack(pkg.dir, join(stage, 'pack'));
			for (const registry of todo) {
				const { ok, output } = await publishTo(registry, tarball, stage);
				if (ok) {
					sent++;
					console.log(
						`  published ${pkg.name}@${pkg.version} to ${registry.name}`,
					);
					continue;
				}
				broken = true;
				failed++;
				console.error(
					`  FAILED    ${pkg.name}@${pkg.version} on ${registry.name}`,
				);
				console.error(
					output
						.trim()
						.split('\n')
						.map((l) => `            ${l}`)
						.join('\n'),
				);
			}
		} finally {
			await restore();
			await rm(stage, { recursive: true, force: true });
		}

		if (sent > 0 && !broken) {
			published++;

			// `changesets/action` pushes this tag straight after, so create it
			// here the way `changeset publish` would. `--force` because a re-run
			// after a partial failure must not stop on a tag it already made.
			const tag = `${pkg.name}@${pkg.version}`;
			const tagged = await $`git tag --force ${tag}`
				.cwd(ROOT)
				.quiet()
				.nothrow();
			if (tagged.exitCode !== 0) {
				console.error(`  warning   could not tag ${tag}`);
				console.error(`            ${tagged.stderr.toString().trim()}`);
			}

			// v1 parsed this stdout line; keep it so a leftover runner still
			// creates GitHub releases. v2 reads `$CHANGESETS_OUTPUT` instead.
			console.log(`New tag: ${tag}`);
			if (changesetsOutput) {
				await appendChangesetsOutput(changesetsOutput, pkg.name, tag);
			}
		}
	}

	console.log(
		`\n${published} published, ${failed} failed, ` +
			`${packages.length - published - failed} already up to date.`,
	);

	if (failed > 0) {
		console.error(
			'\nA publish failed. A 401 or 403 means $NPM_REGISTRY_PUBLISH_TOKEN (npm.softistx.com)\n' +
				'or $GITHUB_TOKEN (`packages: write`) lacks access. See AGENTS.md.',
		);
		process.exit(1);
	}
}

if (import.meta.main) {
	await main();
}
