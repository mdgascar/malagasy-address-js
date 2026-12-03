import { MalagasyAddressError } from './generated/error-codes.ts';
import { type BlobReader, type RegionBlob } from './load-places.ts';

/**
 * A {@link BlobReader} that fetches the raw files from a URL, in a browser or on a server.
 *
 * @param baseUrl - Where the package's `data/` folder is served, ending with a slash.
 * @returns The reader.
 * @throws `Error` from the reader when a file cannot be fetched, and {@link MalagasyAddressError}
 *   `INVALID_FORMAT` when it is not JSON.
 *
 * @example
 * ```ts
 * const read = fetchBlobReader('https://example.com/malagasy-data/');
 * ```
 */
export function fetchBlobReader(baseUrl: string): BlobReader {
  return async (path) => {
    const response = await fetch(new URL(path, baseUrl));
    if (!response.ok) throw new Error(`Could not read ${path}: HTTP ${String(response.status)}.`);
    return (await response.json().catch(() => {
      throw new MalagasyAddressError('INVALID_FORMAT', `${path} is not valid JSON.`);
    })) as RegionBlob;
  };
}
