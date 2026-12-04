import { CORE_TABLES } from './places.ts';
import { formatIn } from './queries.ts';

/**
 * Writes a region, district or commune with its parents in one line, the name of the place first.
 *
 * @param input - The code, such as `MG11102`.
 * @returns The name, then the name of each parent up to the region, separated by commas.
 * @throws {@link MalagasyAddressError} `INVALID_TYPE` for anything but text, `INVALID_FORMAT` for a
 *   badly written code, `UNKNOWN_PLACE` for a code that is not in the list.
 *
 * @example
 * ```ts
 * formatPlace('MG11102'); // 'Antananarivo Avaradrano, Analamanga'
 * ```
 */
export function formatPlace(input: string): string {
  return formatIn(CORE_TABLES, input);
}
