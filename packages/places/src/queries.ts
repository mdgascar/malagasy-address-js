import { WORD_SEPARATOR, foldName } from './fold-name.ts';
import {
  MAX_INPUT_LENGTH,
  MAX_SEARCH_RESULTS,
  MIN_SEARCH_LENGTH,
  PATH_SEPARATOR,
} from './generated/divisions.ts';
import { MalagasyAddressError, type SafeParseResult } from './generated/error-codes.ts';
import { readPlaceCode } from './place-code.ts';
import { readSearchOptions } from './search-options.ts';
import {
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

const RANK_ORDER = ['exact', 'start', 'wordStart', 'inside'] as const;
type Rank = (typeof RANK_ORDER)[number];

interface Match {
  readonly code: string;
  readonly level: PlaceLevel;
  readonly rank: Rank;
  readonly length: number;
}

interface Query {
  readonly foldedText: string;
  readonly within: string;
}

function rankOf(name: string, text: string): Rank | undefined {
  if (name === text) return 'exact';
  if (name.startsWith(text)) return 'start';
  if (`${WORD_SEPARATOR}${name}`.includes(`${WORD_SEPARATOR}${text}`)) return 'wordStart';
  return name.includes(text) ? 'inside' : undefined;
}

function isBelow(code: string, within: string): boolean {
  return code.startsWith(within) && code.length > within.length;
}

function matchesIn(index: SearchIndex, level: PlaceLevel, query: Query): Match[] {
  return index.foldedNames[level]
    .filter(([code]) => isBelow(code, query.within))
    .flatMap(([code, name]) => {
      const rank = rankOf(name, query.foldedText);
      return rank === undefined ? [] : [{ code, level, rank, length: Array.from(name).length }];
    });
}

function byRelevance(left: Match, right: Match): number {
  return (
    RANK_ORDER.indexOf(left.rank) - RANK_ORDER.indexOf(right.rank) ||
    left.length - right.length ||
    (left.code < right.code ? -1 : 1)
  );
}

/**
 * @internal Searches the places whose name contains a text, best match first.
 *
 * @param index - The known places, with their names folded.
 * @param text - What to look for.
 * @param options - The level and the code to search within, or nothing.
 * @returns At most the first 50 matches.
 */
export function searchIn(index: SearchIndex, text: unknown, options?: unknown): PlaceWithParents[] {
  const foldedText = foldedSearchText(text);
  const { levels, within } = readSearchOptions(index.tables, options);
  const query = { foldedText, within };
  return levels
    .flatMap((level) => matchesIn(index, level, query))
    .sort(byRelevance)
    .slice(0, MAX_SEARCH_RESULTS)
    .map(({ code, level }) => placeWithParents(index.tables, code, level));
}

/**
 * @internal Writes a place with its parents in one line.
 *
 * @param tables - The known places.
 * @param input - The code, or any value.
 * @returns The name, then the name of each parent up to the region.
 */
export function formatIn(tables: PlaceTables, input: unknown): string {
  const found = safeFindIn(tables, input);
  if (!found.success) throw found.error;
  const parentNames = found.data.parents.map((parent) => parent.name).reverse();
  return [found.data.name, ...parentNames].join(PATH_SEPARATOR);
}
