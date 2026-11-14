import { describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	appendChangesetsOutput,
	changesetsGitTagEvent,
	DEVELOP_FILES,
	inDependencyOrder,
	isPublished,
	type Pkg,
	pinDocs,
	pinPackageDocs,
	publishBunfig,
	REGISTRIES,
	type Registry,
	readPackages,
} from './publish';

describe('changesets/action@v2 output', () => {
	test('emits one NDJSON git-tag event per line', () => {
		const line = changesetsGitTagEvent(
			'@softistx/shared',
			'@softistx/shared@1.2.3',
		);
		expect(line.endsWith('\n')).toBe(true);
		expect(JSON.parse(line)).toEqual({
			type: 'git-tag',
			tag: '@softistx/shared@1.2.3',
			packageName: '@softistx/shared',
		});
	});

	test('appends events so a second publish does not clobber the first', async () => {
		const dir = await mkdtemp(join(tmpdir(), 'changesets-output-'));
		const path = join(dir, 'output.ndjson');
		await appendChangesetsOutput(
			path,
			'@softistx/i18n',
			'@softistx/i18n@1.0.3',
		);
		await appendChangesetsOutput(
			path,
			'@softistx/shared',
			'@softistx/shared@1.0.4',
		);
		const raw = await readFile(path, 'utf8');
		const events = raw
			.trim()
			.split('\n')
			.map((line) => JSON.parse(line));
		expect(events).toEqual([
			{
				type: 'git-tag',
				tag: '@softistx/i18n@1.0.3',
				packageName: '@softistx/i18n',
			},
			{
				type: 'git-tag',
				tag: '@softistx/shared@1.0.4',
				packageName: '@softistx/shared',
			},
		]);
	});
});

describe('inDependencyOrder', () => {
	const pkg = (name: string, deps: string[] = []): Pkg => ({
		name,
		version: '1.0.0',
		dir: `/packages/${name}`,
		deps: new Set(deps),
	});

	test('publishes a dependency before the package that needs it', () => {
		const order = inDependencyOrder([
			pkg('@softistx/app', ['@softistx/core']),
			pkg('@softistx/core'),
			pkg('@softistx/plugin', ['@softistx/app']),
		]);
		expect(order.map((p) => p.name)).toEqual([
			'@softistx/core',
			'@softistx/app',
			'@softistx/plugin',
		]);
	});

	test('a dependency outside the workspace waits for nothing', () => {
		const order = inDependencyOrder([
			pkg('@softistx/one', ['@softistx/elsewhere']),
		]);
		expect(order.map((p) => p.name)).toEqual(['@softistx/one']);
	});

	test('names the packages in a cycle rather than looping', () => {
		expect(() =>
			inDependencyOrder([
				pkg('@softistx/a', ['@softistx/b']),
				pkg('@softistx/b', ['@softistx/a']),
			]),
		).toThrow('dependency cycle between: @softistx/a, @softistx/b');
	});
});

describe('readPackages', () => {
	test('skips a private package: nothing publishes until v0.1, and the flag is how', async () => {
		const root = await mkdtemp(join(tmpdir(), 'mail-publish-'));
		const manifest = (dir: string, body: Record<string, unknown>) =>
			Bun.write(
				join(root, 'packages', dir, 'package.json'),
				JSON.stringify(body),
			);
		await manifest('janus', {
			name: '@softistx/janus',
			version: '0.0.0',
			private: true,
		});
		await manifest('janus-mongo', {
			name: '@softistx/janus-mongo',
			version: '0.1.0',
			peerDependencies: { '@softistx/janus': '^0.1.0', mongodb: '>=7' },
		});

		const pkgs = await readPackages(root);

		expect(pkgs.map((p) => p.name)).toEqual(['@softistx/janus-mongo']);
		expect([...(pkgs[0]?.deps ?? [])]).toEqual(['@softistx/janus']);
	});
});

describe('the docs a release publishes', () => {
	const tag =
		'https://raw.githubusercontent.com/softistx/nxgt-mail/refs/tags/@softistx/mail-ui@0.2.0/';

	test('pinDocs points every raw file on develop at the release tag', () => {
		expect(
			pinDocs(
				`<img src="${DEVELOP_FILES}packages/mail-ui/previews/a.png"> ${DEVELOP_FILES}b.png`,
				'@softistx/mail-ui',
				'0.2.0',
			),
		).toBe(`<img src="${tag}packages/mail-ui/previews/a.png"> ${tag}b.png`);
	});

	test('pinPackageDocs pins the README and docs/, then puts them back', async () => {
		const dir = await mkdtemp(join(tmpdir(), 'mail-pin-'));
		await mkdir(join(dir, 'docs', 'guide'), { recursive: true });
		const readme = `![a](${DEVELOP_FILES}a.png)\n`;
		const guide = `![b](${DEVELOP_FILES}b.png)\n`;
		await writeFile(join(dir, 'README.md'), readme);
		await writeFile(join(dir, 'docs', 'guide', 'x.md'), guide);
		const restore = await pinPackageDocs(dir, '@softistx/mail-ui', '0.2.0');
		expect(await readFile(join(dir, 'README.md'), 'utf8')).toBe(
			`![a](${tag}a.png)\n`,
		);
		expect(await readFile(join(dir, 'docs', 'guide', 'x.md'), 'utf8')).toBe(
			`![b](${tag}b.png)\n`,
		);
		await restore();
		expect(await readFile(join(dir, 'README.md'), 'utf8')).toBe(readme);
		expect(await readFile(join(dir, 'docs', 'guide', 'x.md'), 'utf8')).toBe(
			guide,
		);
	});

	test('no doc in the repository pins a release tag by hand', async () => {
		const root = join(import.meta.dir, '..');
		const pinned: string[] = [];
		const docs = [
			...new Bun.Glob('packages/*/README.md').scanSync(root),
			...new Bun.Glob('packages/*/docs/**/*.md').scanSync(root),
		];
		expect(docs.length).toBeGreaterThan(7);
		for (const rel of docs) {
			const text = await readFile(join(root, rel), 'utf8');
			if (text.includes('softistx/nxgt-mail/refs/tags/')) pinned.push(rel);
		}
		expect(pinned).toEqual([]);
	});
});

describe('isPublished', () => {
	const answer = (status: number, body?: unknown) =>
		(async () =>
			new Response(body === undefined ? null : JSON.stringify(body), {
				status,
			})) as unknown as typeof fetch;

	test('a 404 means never published', async () => {
		process.env.NPM_REGISTRY_PUBLISH_TOKEN = 't';
		expect(
			await isPublished(
				'@softistx/a',
				'1.0.0',
				REGISTRIES[0] as Registry,
				answer(404),
			),
		).toBe(false);
	});

	test('a listed version is published, an unlisted one is not', async () => {
		process.env.NPM_REGISTRY_PUBLISH_TOKEN = 't';
		const doc = { versions: { '1.0.0': {} } };
		expect(
			await isPublished(
				'@softistx/a',
				'1.0.0',
				REGISTRIES[0] as Registry,
				answer(200, doc),
			),
		).toBe(true);
		expect(
			await isPublished(
				'@softistx/a',
				'1.1.0',
				REGISTRIES[0] as Registry,
				answer(200, doc),
			),
		).toBe(false);
	});

	test('a 401 or 403 throws instead of reading as not published', async () => {
		process.env.NPM_REGISTRY_PUBLISH_TOKEN = 't';
		await expect(
			isPublished(
				'@softistx/a',
				'1.0.0',
				REGISTRIES[0] as Registry,
				answer(401),
			),
		).rejects.toThrow('401');
		await expect(
			isPublished(
				'@softistx/a',
				'1.0.0',
				REGISTRIES[0] as Registry,
				answer(403),
			),
		).rejects.toThrow('403');
	});

	test('reads GitHub Packages with GITHUB_TOKEN and names the registry in an error', async () => {
		process.env.GITHUB_TOKEN = 't';
		await expect(
			isPublished(
				'@softistx/a',
				'1.0.0',
				REGISTRIES[1] as Registry,
				answer(403),
			),
		).rejects.toThrow('GitHub Packages answered 403');
	});

	test('an unset token throws, naming its variable', async () => {
		const saved = process.env.NPM_REGISTRY_PUBLISH_TOKEN;
		delete process.env.NPM_REGISTRY_PUBLISH_TOKEN;
		try {
			await expect(
				isPublished(
					'@softistx/a',
					'1.0.0',
					REGISTRIES[0] as Registry,
					answer(200),
				),
			).rejects.toThrow('NPM_REGISTRY_PUBLISH_TOKEN is unset');
		} finally {
			if (saved === undefined) delete process.env.NPM_REGISTRY_PUBLISH_TOKEN;
			else process.env.NPM_REGISTRY_PUBLISH_TOKEN = saved;
		}
	});
});

describe('registries', () => {
	test('npm.softistx.com is the primary, GitHub Packages follows', () => {
		expect(REGISTRIES.map((r) => r.url)).toEqual([
			'https://npm.softistx.com',
			'https://npm.pkg.github.com',
		]);
	});

	test('the publish bunfig scopes @softistx to the registry and reads the token from the environment', () => {
		expect(publishBunfig(REGISTRIES[1] as Registry)).toBe(
			'[install.scopes]\n"@softistx" = { url = "https://npm.pkg.github.com/", token = "$NPM_REGISTRY_TOKEN" }\n',
		);
	});
});
