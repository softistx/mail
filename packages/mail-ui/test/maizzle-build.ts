import { fileURLToPath } from 'node:url';

/** Where the specs build their throwaway projects. */
export const cases = fileURLToPath(new URL('./.cases', import.meta.url));

const maizzle = fileURLToPath(
	new URL('../node_modules/.bin/maizzle', import.meta.url),
);

/** Runs `maizzle <args>` in `cwd`, as a project runs it. */
export async function run(cwd: string, ...args: string[]) {
	return runIn(process.env, cwd, ...args);
}

/** Runs `maizzle <args>` in `cwd` with the environment `env`. */
export async function runIn(
	env: Record<string, string | undefined>,
	cwd: string,
	...args: string[]
) {
	const child = Bun.spawn([maizzle, ...args], {
		cwd,
		env,
		stdout: 'pipe',
		stderr: 'pipe',
	});
	const [code, stdout, stderr] = await Promise.all([
		child.exited,
		new Response(child.stdout).text(),
		new Response(child.stderr).text(),
	]);
	return { code, output: stdout + stderr };
}

export async function build(cwd: string, ...args: string[]): Promise<void> {
	const { code, output } = await run(cwd, 'build', ...args);
	if (code !== 0) throw new Error(`maizzle build failed:\n${output}`);
}
