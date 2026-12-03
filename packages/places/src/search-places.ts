import { CORE_TABLES, type PlaceLevel, type PlaceWithParents } from './places.ts';
import { createSearchIndex, searchIn } from './queries.ts';

/**
 * Searches the regions, districts and communes whose name contains a text, ignoring case,
 * accents and punctuation. Fokontany are searched with {@link loadPlaces}.
 *
 * @param text - What to look for, at least two characters.
 * @param level - Search only this level; every level when left out.
 * @returns At most 50 places with their parents, in code order. Nothing found is an empty list.
 * @throws {@link MalagasyAddressError} `INVALID_TYPE` for anything but text, `INVALID_FORMAT` for a text that is too short or
 *   too long, or an unknown level.
 *
 * @example
 * ```ts
 * searchPlaces('avaradrano', 'district')[0]?.code; // 'MG11102'
 * searchPlaces('zzzz'); // []
 * ```
 */
export function searchPlaces(text: string, level?: PlaceLevel): PlaceWithParents[] {
  return searchIn(createSearchIndex(CORE_TABLES), text, level);
}
