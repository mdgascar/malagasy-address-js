/** Picks the emitter for a spec module; modules without one get a generic data constant. */
import * as places from './places.ts';
import { constant, GENERATED_HEADER } from '../emit-literals.ts';

const EMITTERS: Readonly<Record<string, (data: never) => string[]>> = {
  places: places.emit,
};

/** The generated file of each module, named after what its data describes. */
const DATA_FILE_NAMES: Readonly<Record<string, string>> = {
  places: 'divisions.ts',
};

const FALLBACK_DATA_FILE_NAME = 'spec-data.ts';

/**
 * The file name the data of `module` is generated into.
 *
 * @example
 * dataFileName('places'); // 'divisions.ts'
 */
export function dataFileName(module: string): string {
  return DATA_FILE_NAMES[module] ?? FALLBACK_DATA_FILE_NAME;
}

export function dataFile(module: string, data: unknown, specVersion: string): string {
  const emit = EMITTERS[module];
  const body = emit === undefined ? [constant('DATA', data)] : emit(data as never);
  return (
    [
      GENERATED_HEADER,
      `// From spec/modules/${module}/data.yaml, spec ${specVersion}.`,
      ...body,
    ].join('\n\n') + '\n'
  );
}

/**
 * The raw data files of a module that publishes some, as paths under `data/` of its package.
 *
 * @example
 * dataBlobs('address', data)[0]?.path; // 'fokontany/MG11.json'
 */
export function dataBlobs(
  module: string,
  data: unknown,
): readonly { readonly path: string; readonly content: string }[] {
  return module === 'places' ? places.blobs(data as never) : [];
}
