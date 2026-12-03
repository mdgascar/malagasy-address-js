import { type SafeParseResult } from './generated/error-codes.ts';
import { CORE_TABLES, type PlaceWithParents } from './places.ts';
import { safeFindIn } from './queries.ts';

/**
 * Finds a place by its code, without throwing. Fokontany are found with {@link loadPlaces}.
 *
 * @param input - The code, in any letter case, with or without spaces around it.
 * @returns `{ success: true, data }` with the place and its parents, or `{ success: false, error }`.
 *
 * @example
 * ```ts
 * const result = safeFindPlace('MG99');
 * if (!result.success) result.error.code; // 'UNKNOWN_PLACE'
 * ```
 */
export function safeFindPlace(input: unknown): SafeParseResult<PlaceWithParents> {
  return safeFindIn(CORE_TABLES, input);
}

/**
 * Finds a region, district or commune by its code, with the places that contain it.
 *
 * @param input - The code, such as `MG11102`.
 * @returns The place and its parents, from the region down.
 * @throws {@link MalagasyAddressError} `INVALID_TYPE` for anything but text, `INVALID_FORMAT` for text that is not a place
 *   code, `UNKNOWN_PLACE` for a well formed code that matches no place.
 *
 * @example
 * ```ts
 * findPlace('MG11102').name; // 'Antananarivo Avaradrano'
 * findPlace('MG11102').parents[0]?.name; // 'Analamanga'
 * ```
 */
export function findPlace(input: string): PlaceWithParents {
  const result = safeFindPlace(input);
  if (!result.success) throw result.error;
  return result.data;
}

/**
 * Finds a place by its code, or gives `undefined` instead of throwing.
 *
 * @param input - The code, or any value.
 * @returns The place, or `undefined` when {@link findPlace} would throw.
 *
 * @example
 * ```ts
 * tryFindPlace('MG11')?.name; // 'Analamanga'
 * tryFindPlace('MG99'); // undefined
 * ```
 */
export function tryFindPlace(input: unknown): PlaceWithParents | undefined {
  const result = safeFindPlace(input);
  return result.success ? result.data : undefined;
}
