/** Every coding rule in docs/CODING.md that a tool can check is enforced here. */
import path from 'node:path';
import eslint from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import nodePlugin from 'eslint-plugin-n';
import tsdoc from 'eslint-plugin-tsdoc';
import tseslint from 'typescript-eslint';

const MIN_NODE_VERSION = '>=22.18.0';
/** Coding rule 2 limits (docs/CODING.md) */
const MAX_COMPLEXITY = 10;
const MAX_PARAMS = 3;
const MAX_DEPTH = 2;
const MAX_FUNCTION_LINES = 20;
const MIN_IDENTIFIER_LENGTH = 2;
const LIBRARY_SOURCES = ['packages/*/src/**/*.ts'];
const GENERATED_SOURCES = ['packages/*/src/generated/**'];
const EXPORTED_FUNCTIONS = [
  'ExportNamedDeclaration > FunctionDeclaration',
  'ExportNamedDeclaration > TSDeclareFunction',
  'MethodDefinition:not([accessibility="private"])',
];
const TEST_FILES = ['**/*.test.ts', '**/*.bench.ts', 'conformance/**'];

const namingRules = [
  { selector: 'default', format: ['camelCase'], leadingUnderscore: 'forbid' },
  { selector: 'import', format: ['camelCase', 'PascalCase'] },
  {
    selector: 'parameter',
    modifiers: ['unused'],
    format: ['camelCase'],
    leadingUnderscore: 'allow',
  },
  { selector: 'variable', format: ['camelCase', 'UPPER_CASE', 'PascalCase'] },
  { selector: 'typeLike', format: ['PascalCase'] },
  { selector: 'enumMember', format: ['UPPER_CASE'] },
  { selector: 'objectLiteralProperty', format: null },
  { selector: 'typeProperty', format: null },
  {
    selector: ['variable', 'parameter', 'accessor'],
    types: ['boolean'],
    format: ['PascalCase'],
    prefix: ['is', 'has', 'can', 'should', 'was'],
  },
];

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', 'spec/**', 'coverage/**'] },
  eslint.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: path.resolve(import.meta.dirname, '..'),
      },
    },
    rules: {
      '@typescript-eslint/naming-convention': ['error', ...namingRules],
      'id-length': [
        'error',
        { min: MIN_IDENTIFIER_LENGTH, exceptions: ['i', 'n', '_'], properties: 'never' },
      ],
      complexity: ['error', MAX_COMPLEXITY],
      'max-params': ['error', MAX_PARAMS],
      'max-depth': ['error', MAX_DEPTH],
      'prefer-const': 'error',
      'no-param-reassign': ['error', { props: true }],
      '@typescript-eslint/prefer-readonly': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-magic-numbers': [
        'error',
        {
          ignore: [0, 1, -1],
          ignoreArrayIndexes: true,
          enforceConst: true,
          ignoreDefaultValues: true,
          ignoreEnums: true,
          detectObjects: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
        },
      ],
      'prefer-regex-literals': ['error', { disallowRedundantWrapping: true }],
    },
  },
  {
    files: LIBRARY_SOURCES,
    plugins: { jsdoc, tsdoc, n: nodePlugin },
    settings: { node: { version: MIN_NODE_VERSION } },
    rules: {
      'n/no-unsupported-features/es-syntax': 'error',
      'n/no-unsupported-features/es-builtins': 'error',
      'n/no-unsupported-features/node-builtins': 'error',
      'max-lines-per-function': [
        'error',
        { max: MAX_FUNCTION_LINES, skipBlankLines: true, skipComments: true },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: ':function > Identifier.params > TSTypeAnnotation > TSBooleanKeyword',
          message: 'No flag arguments: split into two functions or take an options value.',
        },
        {
          selector: 'ClassDeclaration[superClass.name!="Error"][superClass]',
          message: 'No inheritance hierarchies: share logic with small internal functions.',
        },
      ],
      'no-console': 'error',
      'no-restricted-globals': ['error', 'process', 'window', 'document', 'globalThis'],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*', 'fs', 'path', 'os', 'http', 'https'],
              message: 'Library code does no I/O.',
            },
          ],
        },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'Pass the date in; library code is pure.' },
        { object: 'Math', property: 'random', message: 'Library code is deterministic.' },
      ],
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: { esm: true },
          require: { FunctionDeclaration: true, ClassDeclaration: true },
        },
      ],
      'jsdoc/require-example': [
        'error',
        {
          exemptedBy: ['internal'],
          contexts: [
            'ExportNamedDeclaration > FunctionDeclaration',
            'ExportNamedDeclaration > ClassDeclaration',
          ],
        },
      ],
      'jsdoc/require-description': ['error', { exemptedBy: ['internal'] }],
      'jsdoc/require-param': ['error', { checkDestructured: false, contexts: EXPORTED_FUNCTIONS }],
      'jsdoc/require-param-type': 'off',
      'jsdoc/require-returns': ['error', { contexts: EXPORTED_FUNCTIONS }],
      'jsdoc/require-returns-type': 'off',
      'jsdoc/check-tag-names': ['error', { definedTags: ['internal', 'remarks', 'throws'] }],
      'tsdoc/syntax': 'error',
    },
  },
  {
    files: GENERATED_SOURCES,
    rules: { '@typescript-eslint/no-magic-numbers': 'off', 'max-lines-per-function': 'off' },
  },
  {
    files: TEST_FILES,
    rules: {
      'max-lines-per-function': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
);
