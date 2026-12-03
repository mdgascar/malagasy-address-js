import { foldName } from './fold-name.ts';
import { MAX_INPUT_LENGTH, MAX_SEARCH_RESULTS, MIN_SEARCH_LENGTH } from './generated/divisions.ts';
import { MalagasyAddressError, type SafeParseResult } from './generated/error-codes.ts';
import { readPlaceCode } from './place-code.ts';
import {
  PLACE_LEVELS,
  childLevelOf,
  placeWithParents,
  placeWithoutParents,
  type Place,
  type PlaceLevel,
  type PlaceTables,
  type PlaceWithParents,
} from './places.ts';

const NOT_TEXT_MESSAGE = 'Expected the text to search for as a string.';
const TOO_LONG_MESSAGE = `Search for at most ${String(MAX_INPUT_LENGTH)} characters.`;
const TOO_SHORT_MESSAGE = `Search for at least ${String(MIN_SEARCH_LENGTH)} characters.`;
const UNKNOWN_LEVEL_MESSAGE = `Expected a level: ${PLACE_LEVELS.join(', ')}.`;

/**
 * @internal Finds a place by its code without throwing.
 *
 * @param tables - The known places.
 * @param input - The code, or any value.
 * @returns The place with its parents, or the reason it was rejected.
 */
export function safeFindIn(tables: PlaceTables, input: unknown): SafeParseResult<PlaceWithParents> {
  const known = readPlaceCode(tables, input);
  return known.success
    ? { success: true, data: placeWithParents(tables, known.data.code, known.data.level) }
    : known;
}

function placesOf(tables: PlaceTables, level: PlaceLevel, parentCode: string): Place[] {
  return Object.keys(tables[level])
    .filter((code) => code.startsWith(parentCode))
    .map((code) => placeWithoutParents(tables, code, level));
}

/**
 * @internal Lists the places directly below a place, or the regions.
 *
 * @param tables - The known places.
 * @param parentCode - The code of the parent, or nothing for the regions.
 * @returns The places in code order.
 */
export function listIn(tables: PlaceTables, parentCode?: string | null): Place[] {
  if (parentCode === undefined || parentCode === null) return placesOf(tables, 'region', '');
  const parent = readPlaceCode(tables, parentCode);
  if (!parent.success) throw parent.error;
  const level = childLevelOf(parent.data.level);
  return level === undefined ? [] : placesOf(tables, level, parent.data.code);
}

function foldedSearchText(text: unknown): string {
  if (typeof text !== 'string') throw new MalagasyAddressError('INVALID_TYPE', NOT_TEXT_MESSAGE);
  if (Array.from(text).length > MAX_INPUT_LENGTH) {
    throw new MalagasyAddressError('INVALID_FORMAT', TOO_LONG_MESSAGE);
  }
  const folded = foldName(text);
  if (folded.length < MIN_SEARCH_LENGTH) {
    throw new MalagasyAddressError('INVALID_FORMAT', TOO_SHORT_MESSAGE);
  }
  return folded;
}

function searchedLevels(level: PlaceLevel | undefined): readonly PlaceLevel[] {
  if (level === undefined) return PLACE_LEVELS;
  if (!PLACE_LEVELS.includes(level)) {
    throw new MalagasyAddressError('INVALID_FORMAT', UNKNOWN_LEVEL_MESSAGE);
  }
  return [level];
}

type FoldedNames = Readonly<Record<PlaceLevel, readonly (readonly [string, string])[]>>;

/** The tables with every name folded once, so each search only compares text. */
export interface SearchIndex {
  readonly tables: PlaceTables;
  readonly foldedNames: FoldedNames;
}

/**
 * @internal Folds every name of the tables once, for {@link searchIn}.
 *
 * @param tables - The known places.
 * @returns The tables with their folded names.
 *
 * @example
 * ```ts
 * createSearchIndex(CORE_TABLES).foldedNames.region[0]; // ['MG11', 'analamanga']
 * ```
 */
export function createSearchIndex(tables: PlaceTables): SearchIndex {
  const fold = (level: PlaceLevel): FoldedNames[PlaceLevel] =>
    Object.entries(tables[level]).map(([code, name]) => [code, foldName(name)] as const);
  const foldedNames: FoldedNames = {
    region: fold('region'),
    district: fold('district'),
    commune: fold('commune'),
    fokontany: fold('fokontany'),
  };
  return { tables, foldedNames };
}

function codesContaining(
  index: SearchIndex,
  level: PlaceLevel,
  foldedText: string,
): [string, PlaceLevel][] {
  return index.foldedNames[level]
    .filter(([, name]) => name.includes(foldedText))
    .map(([code]) => [code, level]);
}

function byCode(left: readonly [string, PlaceLevel], right: readonly [string, PlaceLevel]): number {
  return left[0] < right[0] ? -1 : 1;
}

/**
 * @internal Searches the places whose name contains a text.
 *
 * @param index - The known places, with their names folded.
 * @param text - What to look for.
 * @param level - Search only this level, or every level when left out.
 * @returns At most the first 50 matches, in code order.
 */
export function searchIn(
  index: SearchIndex,
  text: unknown,
  level?: PlaceLevel,
): PlaceWithParents[] {
  const folded = foldedSearchText(text);
  const found = new Map(
    searchedLevels(level).flatMap((searched) => codesContaining(index, searched, folded)),
  );
  return [...found]
    .sort(byCode)
    .slice(0, MAX_SEARCH_RESULTS)
    .map(([code, foundLevel]) => placeWithParents(index.tables, code, foundLevel));
}
