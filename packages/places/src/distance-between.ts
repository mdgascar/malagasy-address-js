import { CORE_GEO, safeDistanceIn } from './geo.ts';
import { CORE_TABLES } from './places.ts';

/**
 * Measures the distance in kilometres between the points of two places, along the surface of the
 * Earth, rounded to metres.
 *
 * @param codeA - The code of the first place.
 * @param codeB - The code of the second place.
 * @returns The distance in km; `0` for the same place.
 * @throws {@link MalagasyAddressError} `INVALID_TYPE`, `INVALID_FORMAT` or `UNKNOWN_PLACE` for a code that {@link findPlace} would refuse.
 *
 * @example
 * ```ts
 * distanceBetween('MG11', 'MG12'); // the km between Analamanga and Vakinankaratra
 * ```
 */
export function distanceBetween(codeA: string, codeB: string): number {
  const result = safeDistanceIn(CORE_TABLES, CORE_GEO, [codeA, codeB]);
  if (!result.success) throw result.error;
  return result.data;
}
