// `bun bump.ts <patch|minor|major|X.Y.Z>`: sets the version in all three places and turns the
// changelog's Unreleased section into that release. Writes nothing unless everything checks out.
// shortcut: no pre-releases, add them when an rc is needed again (npm needs `--tag next` for those)
import { join } from 'node:path';

const root = join(import.meta.dir, '../../..');
const fail = (message: string): never => {
	console.error(`✗ ${message}`);
	process.exit(1);
};

const pkgPath = join(root, 'package.json');
const addonPath = join(root, 'packages/sv/package.json');
const logPath = join(root, 'CHANGELOG.md');
const pkg = await Bun.file(pkgPath).json();
const addon = await Bun.file(addonPath).json();
const log = await Bun.file(logPath).text();

const current: string = pkg.sveet.version;
const [major, minor, patch] = current.split('.').map(Number);
const arg = process.argv[2] ?? '';
const next =
	{
		major: `${major + 1}.0.0`,
		minor: `${major}.${minor + 1}.0`,
		patch: `${major}.${minor}.${patch + 1}`
	}[arg] ?? arg;
if (!/^\d+\.\d+\.\d+$/.test(next)) fail(`"${arg}" is not patch, minor, major or X.Y.Z`);
if (Bun.semver.order(next, current) !== 1) fail(`${next} is not newer than ${current}`);

const notes = log.match(/^## \[Unreleased\]\n([\s\S]*?)(?=^## \[)/m)?.[1].trim();
if (!notes) fail('CHANGELOG.md has nothing under [Unreleased]: describe the release there first');
const compare = 'https://github.com/nerdwerk/sveet/compare';
const link = `[Unreleased]: ${compare}/v${current}...HEAD`;
if (!log.includes(link)) fail(`CHANGELOG.md has no "${link}" link`);

pkg.version = pkg.sveet.version = addon.version = next;
await Bun.write(pkgPath, JSON.stringify(pkg, null, '\t') + '\n');
await Bun.write(addonPath, JSON.stringify(addon, null, '\t') + '\n');
await Bun.write(
	logPath,
	log
		.replace(
			'## [Unreleased]\n',
			`## [Unreleased]\n\n## [${next}] - ${new Date().toISOString().slice(0, 10)}\n`
		)
		.replace(
			link,
			`[Unreleased]: ${compare}/v${next}...HEAD\n[${next}]: ${compare}/v${current}...v${next}`
		)
);
console.log(next);
