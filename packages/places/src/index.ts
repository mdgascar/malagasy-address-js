/**
 * The regions, districts, communes and fokontany of Madagascar. Part of malagasy-address by Mdgascar.
 *
 * @packageDocumentation
 */
export { findPlace, safeFindPlace, tryFindPlace } from './find-place.ts';
export { distanceBetween } from './distance-between.ts';
export { formatPlace } from './format-place.ts';
export { locatePlace, safeLocatePlace } from './locate-place.ts';
export { nearestPlace } from './nearest-place.ts';
export { type PlaceLocation } from './geo.ts';
export { listPlaces } from './list-places.ts';
export { searchPlaces } from './search-places.ts';
export { type PlaceBook } from './place-book.ts';
export { type SearchOptions } from './search-options.ts';
export {
  loadPlaces,
  type BlobReader,
  type FokontanyOfCommune,
  type GeoBlob,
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
