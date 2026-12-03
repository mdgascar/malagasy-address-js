import { CORE_GEO, safeLocateIn, type PlaceLocation } from './geo.ts';
import { CORE_TABLES } from './places.ts';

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
  const result = safeLocateIn(CORE_TABLES, CORE_GEO, input);
  if (!result.success) throw result.error;
  return result.data;
}
