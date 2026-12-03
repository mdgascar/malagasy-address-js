import { CORE_GEO, safeLocateIn, type PlaceLocation } from './geo.ts';
import { type SafeParseResult } from './generated/error-codes.ts';
import { CORE_TABLES } from './places.ts';

/**
 * Finds where a place is and how big it is, without throwing. Fokontany are found with {@link loadPlaces}.
 *
 * @param input - The code, in any letter case, with or without spaces around it.
 * @returns `{ success: true, data }` with the location, or `{ success: false, error }`.
 *
 * @example
 * ```ts
 * const result = safeLocatePlace('MG99');
 * if (!result.success) result.error.code; // 'UNKNOWN_PLACE'
 * ```
 */
export function safeLocatePlace(input: unknown): SafeParseResult<PlaceLocation> {
  return safeLocateIn(CORE_TABLES, CORE_GEO, input);
}

/**
 * Finds the point and the area of a region, district or commune.
 *
 * @param input - The code, such as `MG11102`.
 * @returns The latitude and longitude in degrees (5 decimals) and the area in km2 (2 decimals).
 * @throws {@link MalagasyAddressError} `INVALID_TYPE` for anything but text, `INVALID_FORMAT` for text that is not a place
 *   code, `UNKNOWN_PLACE` for a well formed code that matches no place.
 *
 * @example
 * ```ts
 * locatePlace('MG11').areaKm2; // the area of Analamanga in km2
 * ```
 */
export function locatePlace(input: string): PlaceLocation {
  const result = safeLocatePlace(input);
  if (!result.success) throw result.error;
  return result.data;
}
