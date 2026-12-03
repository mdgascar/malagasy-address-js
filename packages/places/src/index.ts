/**
 * The regions, districts, communes and fokontany of Madagascar. Part of malagasy-address by Mdgascar.
 *
 * @packageDocumentation
 */
export { findPlace, safeFindPlace, tryFindPlace } from './find-place.ts';
export { listPlaces } from './list-places.ts';
export { searchPlaces } from './search-places.ts';
export {
  safeListPlaces,
  safeSearchPlaces,
  tryListPlaces,
  trySearchPlaces,
} from './safe-writers.ts';
export { type PlaceBook } from './place-book.ts';
export {
  loadPlaces,
  type BlobReader,
  type FokontanyOfCommune,
  type LoadPlacesOptions,
  type RegionBlob,
} from './load-places.ts';
export { fetchBlobReader } from './fetch-blob-reader.ts';
export { type Place, type PlaceLevel, type PlaceWithParents } from './places.ts';
export {
  MalagasyAddressError,
  SPEC_VERSION,
  describeError,
  type ErrorCode,
  type MessageLocale,
  type SafeParseResult,
} from './generated/error-codes.ts';
