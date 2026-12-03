import { type SafeParseResult } from './generated/error-codes.ts';
import { type Place, type PlaceTables, type PlaceWithParents } from './places.ts';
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
}

/**
 * @internal The functions of the package over a given set of places.
 *
 * @param tables - The known places.
 * @returns The address book.
 */
export function createPlaceBook(tables: PlaceTables): PlaceBook {
  const searchIndex = createSearchIndex(tables);
  const safeFindPlace = (input: unknown): SafeParseResult<PlaceWithParents> =>
    safeFindIn(tables, input);
  return {
    safeFindPlace,
    findPlace: (input) => {
      const result = safeFindPlace(input);
      if (!result.success) throw result.error;
      return result.data;
    },
    tryFindPlace: (input) => {
      const result = safeFindPlace(input);
      return result.success ? result.data : undefined;
    },
    listPlaces: (parentCode) => listIn(tables, parentCode),
    searchPlaces: (text, options) => searchIn(searchIndex, text, options),
    formatPlace: (input) => formatIn(tables, input),
  };
}
