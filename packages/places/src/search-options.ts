import { MalagasyAddressError } from './generated/error-codes.ts';
import { readPlaceCode } from './place-code.ts';
import { PLACE_LEVELS, type PlaceLevel, type PlaceTables } from './places.ts';

/**
 * What to keep in a search.
 *
 * @example
 * ```ts
 * const options: SearchOptions = { level: 'fokontany', within: 'MG11102' };
 * ```
 */
export interface SearchOptions {
  /** Keep only this level; every level when left out. */
  readonly level?: PlaceLevel;
  /** Keep only the places below this code; the whole country when left out. */
  readonly within?: string;
}

/** The options of a search, read once: the levels to look at and the code they must start with. */
export interface ReadSearchOptions {
  readonly levels: readonly PlaceLevel[];
  readonly within: string;
}

const OPTION_KEYS: readonly string[] = ['level', 'within'];
const NOT_OPTIONS_MESSAGE =
  'Expected the search options as an object, such as { level: "commune" }.';
const UNKNOWN_OPTION_MESSAGE = `Expected only the options ${OPTION_KEYS.join(', ')}.`;
const UNKNOWN_LEVEL_MESSAGE = `Expected a level: ${PLACE_LEVELS.join(', ')}.`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function levelsOf(level: unknown): readonly PlaceLevel[] {
  if (level === undefined) return PLACE_LEVELS;
  const known = PLACE_LEVELS.find((candidate) => candidate === level);
  if (known === undefined) throw new MalagasyAddressError('INVALID_FORMAT', UNKNOWN_LEVEL_MESSAGE);
  return [known];
}

function withinCodeOf(tables: PlaceTables, within: unknown): string {
  if (within === undefined) return '';
  const known = readPlaceCode(tables, within);
  if (!known.success) throw known.error;
  return known.data.code;
}

/**
 * @internal Reads the options of a search, or throws the reason they are not valid.
 *
 * @param tables - The known places.
 * @param options - The options, or any value.
 * @returns The levels to search and the code the places must be below.
 */
export function readSearchOptions(tables: PlaceTables, options: unknown): ReadSearchOptions {
  if (options === undefined) return { levels: PLACE_LEVELS, within: '' };
  if (!isRecord(options)) throw new MalagasyAddressError('INVALID_TYPE', NOT_OPTIONS_MESSAGE);
  if (Object.keys(options).some((key) => !OPTION_KEYS.includes(key))) {
    throw new MalagasyAddressError('INVALID_FORMAT', UNKNOWN_OPTION_MESSAGE);
  }
  return { levels: levelsOf(options['level']), within: withinCodeOf(tables, options['within']) };
}
