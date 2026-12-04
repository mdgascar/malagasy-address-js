import { CORE_TABLES, type PlaceWithParents } from './places.ts';
import { createSearchIndex, searchIn } from './queries.ts';
import { type SearchOptions } from './search-options.ts';

/**
 * Searches the regions, districts and communes whose name contains a text, ignoring case,
 * accents and punctuation. Fokontany are searched with {@link loadPlaces}.
 *
 * @param text - What to look for, at least two characters.
 * @param options - Keep one `level`, or the places `within` a code.
 * @returns At most 50 places with their parents, best match first: the exact name, then names
 *   starting with the text, then words, then the rest. Nothing found is an empty list.
 * @throws {@link MalagasyAddressError} `INVALID_TYPE` for anything but text, `INVALID_FORMAT` for a text that is too short or
 *   too long, or an unknown option or level.
 *   `INVALID_TYPE` for options that are not an object, `UNKNOWN_PLACE` for an unknown `within` code.
 *
 * @example
 * ```ts
 * searchPlaces('avaradrano', { level: 'district' })[0]?.code; // 'MG11102'
 * searchPlaces('ambohi', { within: 'MG11102', level: 'commune' })[0]?.code; // 'MG11102050'
 * searchPlaces('zzzz'); // []
 * ```
 */
export function searchPlaces(text: string, options?: SearchOptions): PlaceWithParents[] {
  return searchIn(createSearchIndex(CORE_TABLES), text, options);
}
