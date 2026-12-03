import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { BlobReader, RegionBlob } from '@mdgascar/places';

const ADDRESS_DATA_DIR = fileURLToPath(new URL('../packages/places/data/', import.meta.url));

/**
 * Reads the raw files of the address package from the disk, for the tests and the conformance run.
 *
 * @returns A reader of `fokontany/<region>.json`.
 */
export function fileBlobReader(): BlobReader {
  return async (path) => {
    return JSON.parse(await readFile(`${ADDRESS_DATA_DIR}${path}`, 'utf8')) as RegionBlob;
  };
}
