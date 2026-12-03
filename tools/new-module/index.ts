/**
 * Scaffolds the JS side of a module that already exists in spec/: a package and test wiring.
 * Usage: just new-module <name>   (lower-case, e.g. ariary)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  JSON_INDENT,
  MODULES_DIR,
  PACKAGES_DIR,
  ROOT_DIR,
  readSpecVersion,
} from '../lib/spec-files.ts';

const MODULE_NAME = /^[a-z][a-z0-9-]*$/;
const TEMPLATE_PACKAGE = 'number-words';
const COPIED_FILES = ['tsup.config.ts', 'api-extractor.json', 'LICENSE'] as const;
const USAGE =
  'Usage: just new-module <name>  (lower-case letters, digits and hyphens, e.g. date-time)';
const PLACEHOLDER_SUMMARY = 'Describe this module in one sentence.';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function readModuleName(): string {
  const name = process.argv[2] ?? '';
  if (!MODULE_NAME.test(name)) return fail(USAGE);
  if (!existsSync(join(MODULES_DIR, name, 'data.yaml'))) {
    return fail(
      `Module "${name}" is not in spec/. Add it to malagasy-address-spec and bump the submodule first.`,
    );
  }
  if (existsSync(join(PACKAGES_DIR, name))) return fail(`Module "${name}" already exists.`);
  return name;
}

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log(`created ${path.slice(ROOT_DIR.length)}`);
}

function readTemplate(file: string): string {
  return readFileSync(join(PACKAGES_DIR, TEMPLATE_PACKAGE, file), 'utf8');
}

function manifestFor(name: string): string {
  const template = JSON.parse(readTemplate('package.json')) as Record<string, unknown>;
  const manifest = JSON.stringify(
    {
      ...template,
      name: `@mdgascar/${name}`,
      description: PLACEHOLDER_SUMMARY,
      keywords: ['madagascar', 'malagasy', name],
    },
    null,
    JSON_INDENT,
  );
  return manifest.replaceAll(`packages/${TEMPLATE_PACKAGE}`, `packages/${name}`);
}

function readmeFor(name: string): string {
  return `# @mdgascar/${name}

${PLACEHOLDER_SUMMARY}

Implements spec ${readSpecVersion()}.

\`\`\`sh
npm install @mdgascar/${name}
\`\`\`

Rules and sources: [spec/${name}](https://github.com/mdgascar/malagasy-address-spec/blob/dev/modules/${name}/README.md).
`;
}

function indexFor(name: string, functionName: string): string {
  return `/**
 * ${PLACEHOLDER_SUMMARY} Part of malagasy-address by Mdgascar.
 *
 * @packageDocumentation
 */
export { ${functionName} } from './${name}.ts';
export { MalagasyAddressError, SPEC_VERSION, type ErrorCode } from './generated/error-codes.ts';
`;
}

function sourceFor(functionName: string): string {
  return `import { MalagasyAddressError } from './generated/error-codes.ts';

/**
 * Placeholder: replace with the module's real function, spec first.
 *
 * @param input - A string.
 * @returns The same string.
 * @throws {@link MalagasyAddressError} \`INVALID_TYPE\` if \`input\` is not a string.
 *
 * @example
 * \`\`\`ts
 * ${functionName}('example'); // 'example'
 * \`\`\`
 */
export function ${functionName}(input: unknown): string {
  if (typeof input !== 'string') throw new MalagasyAddressError('INVALID_TYPE', 'Expected a string.');
  return input;
}
`;
}

function registerConformanceFunction(name: string, functionName: string): void {
  const path = join(ROOT_DIR, 'conformance', 'functions.json');
  const defaults = JSON.parse(readFileSync(path, 'utf8')) as Record<string, string>;
  const sorted = Object.fromEntries(Object.entries({ ...defaults, [name]: functionName }).sort());
  writeFileSync(path, `${JSON.stringify(sorted, null, JSON_INDENT)}\n`);
  console.log(`registered ${name} → ${functionName} in conformance/functions.json`);
}

function scaffold(name: string): void {
  const packageDir = join(PACKAGES_DIR, name);
  const functionName = `check${name.charAt(0).toUpperCase()}${name.slice(1)}Input`;
  write(join(packageDir, 'package.json'), `${manifestFor(name)}\n`);
  for (const file of COPIED_FILES) write(join(packageDir, file), readTemplate(file));
  write(join(packageDir, 'README.md'), readmeFor(name));
  write(join(packageDir, 'src', 'index.ts'), indexFor(name, functionName));
  write(join(packageDir, 'src', `${name}.ts`), sourceFor(functionName));
  write(join(packageDir, 'etc', '.gitkeep'), '');
  registerConformanceFunction(name, functionName);
  console.log('Next: run `just codegen` and `just test`.');
}

scaffold(readModuleName());
