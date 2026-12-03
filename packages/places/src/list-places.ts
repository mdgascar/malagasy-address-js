import { CORE_TABLES, type Place } from './places.ts';
import { listIn } from './queries.ts';

/**
 * Lists the places directly below a place, or the regions when no code is given. Fokontany are
 * listed with {@link loadPlaces}.
 *
 * @param parentCode - The code of the parent, or nothing for the regions.
 * @returns The places in code order.
 * @throws {@link MalagasyAddressError} `INVALID_TYPE` for anything but text, `INVALID_FORMAT` for text that is not a place
 *   code, `UNKNOWN_PLACE` for a well formed code that matches no place.
 *
 * @example
 * ```ts
 * listPlaces()[0]?.level; // 'region'
 * listPlaces('MG11').map((district) => district.name)[0]; // 'Antananarivo Avaradrano'
 * ```
 */
export function listPlaces(parentCode?: string | null): Place[] {
  return listIn(CORE_TABLES, parentCode);
}
