import {
  safeDistanceIn,
  safeLocateIn,
  safeNearestIn,
  type GeoTables,
  type PlaceLocation,
} from './geo.ts';
import { type SafeParseResult } from './generated/error-codes.ts';
import { type Place, type PlaceLevel, type PlaceTables, type PlaceWithParents } from './places.ts';
import { createSearchIndex, formatIn, listIn, safeFindIn, searchIn } from './queries.ts';
import { type SearchOptions } from './search-options.ts';

/**
 * Every region, district, commune and the fokontany that were loaded, with the same functions as
 * the package: build one with {@link loadPlaces}.
 *
 * @example
 * ```ts
 * const places = await loadPlaces({ read, regions: ['MG11'] });
 * places.findPlace('MG11102430001').name; // 'Ankadinandriana'
 * ```
 */
export interface PlaceBook {
  /** Like {@link findPlace}, with the loaded fokontany. */
  readonly findPlace: (input: string) => PlaceWithParents;
  /** Like {@link safeFindPlace}, with the loaded fokontany. */
  readonly safeFindPlace: (input: unknown) => SafeParseResult<PlaceWithParents>;
  /** Like {@link tryFindPlace}, with the loaded fokontany. */
  readonly tryFindPlace: (input: unknown) => PlaceWithParents | undefined;
  /** Like {@link listPlaces}, with the loaded fokontany. */
  readonly listPlaces: (parentCode?: string | null) => Place[];
  /** Like {@link searchPlaces}, with the loaded fokontany. */
  readonly searchPlaces: (text: string, options?: SearchOptions) => PlaceWithParents[];
  /** Like {@link formatPlace}, with the loaded fokontany. */
  readonly formatPlace: (input: string) => string;
  /** Like {@link locatePlace}, with the loaded fokontany. */
  readonly locatePlace: (input: string) => PlaceLocation;
  /** Like {@link distanceBetween}, with the loaded fokontany. */
  readonly distanceBetween: (codeA: string, codeB: string) => number;
  /** Like {@link nearestPlace}, with the loaded fokontany. */
  readonly nearestPlace: (
    latitude: number,
    longitude: number,
    level: PlaceLevel,
  ) => PlaceWithParents;
}

function orThrow<T>(result: SafeParseResult<T>): T {
  if (!result.success) throw result.error;
  return result.data;
}

function createGeoFunctions(
  tables: PlaceTables,
  geo: GeoTables,
): Pick<PlaceBook, 'locatePlace' | 'distanceBetween' | 'nearestPlace'> {
  return {
    locatePlace: (input) => orThrow(safeLocateIn(tables, geo, input)),
    distanceBetween: (codeA, codeB) => orThrow(safeDistanceIn(tables, geo, [codeA, codeB])),
    nearestPlace: (latitude, longitude, level) =>
      orThrow(safeNearestIn(tables, geo, [latitude, longitude, level])),
  };
}

/**
 * @internal The functions of the package over a given set of places.
 *
 * @param tables - The known places.
 * @param geo - Their points and areas.
 * @returns The address book.
 */
export function createPlaceBook(tables: PlaceTables, geo: GeoTables): PlaceBook {
  const searchIndex = createSearchIndex(tables);
  const safeFindPlace = (input: unknown): SafeParseResult<PlaceWithParents> =>
    safeFindIn(tables, input);
  return {
    safeFindPlace,
    findPlace: (input) => orThrow(safeFindPlace(input)),
    tryFindPlace: (input) => {
      const result = safeFindPlace(input);
      return result.success ? result.data : undefined;
    },
    listPlaces: (parentCode) => listIn(tables, parentCode),
    searchPlaces: (text, options) => searchIn(searchIndex, text, options),
    formatPlace: (input) => formatIn(tables, input),
    ...createGeoFunctions(tables, geo),
  };
}
