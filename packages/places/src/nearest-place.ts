import { CORE_GEO, safeNearestIn } from './geo.ts';
import { CORE_TABLES, type PlaceLevel, type PlaceWithParents } from './places.ts';

/**
 * Finds the region, district or commune of a level whose point is nearest to a point. It answers
 * "nearest point", not "contains": near a boundary the place that contains the point can be another.
 *
 * @param latitude - Latitude in degrees, inside Madagascar.
 * @param longitude - Longitude in degrees, inside Madagascar.
 * @param level - The level to look at.
 * @returns The place and its parents. Fokontany need {@link loadPlaces}.
 * @throws {@link MalagasyAddressError} `INVALID_TYPE` for a latitude or longitude that is not a finite number or a level
 *   that is not text, `INVALID_FORMAT` for an unknown level, `OUT_OF_RANGE` for a point out of range or outside
 *   Madagascar, `UNKNOWN_PLACE` when no place of the level is loaded.
 *
 * @example
 * ```ts
 * nearestPlace(-18.9, 47.52, 'region').name; // 'Analamanga'
 * ```
 */
export function nearestPlace(
  latitude: number,
  longitude: number,
  level: PlaceLevel,
): PlaceWithParents {
  const result = safeNearestIn(CORE_TABLES, CORE_GEO, [latitude, longitude, level]);
  if (!result.success) throw result.error;
  return result.data;
}
