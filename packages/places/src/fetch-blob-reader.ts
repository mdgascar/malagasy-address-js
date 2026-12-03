import { type BlobReader, type RegionBlob } from './load-places.ts';

/**
 * A {@link BlobReader} that fetches the raw files from a URL, in a browser or on a server.
 *
 * @param baseUrl - Where the package's `data/` folder is served, ending with a slash.
 * @returns The reader.
 * @throws `Error` from the reader when a file cannot be fetched.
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
    return (await response.json()) as RegionBlob;
  };
}
