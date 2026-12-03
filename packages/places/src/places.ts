import { CODE_LENGTHS, COMMUNES, DISTRICTS, REGIONS } from './generated/divisions.ts';

/**
 * The four levels of the administrative divisions of Madagascar, from the largest to the smallest.
 *
 * @example
 * ```ts
 * const level: PlaceLevel = 'commune';
 * ```
 */
export type PlaceLevel = 'region' | 'district' | 'commune' | 'fokontany';

/**
 * A region, district, commune or fokontany. Several fokontany share a name, so the code is what
 * tells them apart.
 *
 * @example
 * ```ts
 * const place: Place = { code: 'MG11', level: 'region', name: 'Analamanga' };
 * ```
 */
export interface Place {
  /** The code: `MG11`, `MG11102`, `MG11102430`, `MG11102430001`. */
  readonly code: string;
  /** The level of the place. */
  readonly level: PlaceLevel;
  /** The name of the place. */
  readonly name: string;
}

/**
 * A {@link Place} with the places that contain it.
 *
 * @example
 * ```ts
 * findPlace('MG11102').parents[0]?.name; // 'Analamanga'
 * ```
 */
export interface PlaceWithParents extends Place {
  /** The places above it, from the region down to the direct parent. */
  readonly parents: readonly Place[];
}

/** @internal The name of every known place, by level and code. */
export type PlaceTables = Readonly<Record<PlaceLevel, Readonly<Record<string, string>>>>;

/** @internal The levels from the largest to the smallest. */
export const PLACE_LEVELS: readonly PlaceLevel[] = ['region', 'district', 'commune', 'fokontany'];

/** @internal The places that are always there: every level but the fokontany. */
export const CORE_TABLES: PlaceTables = {
  region: REGIONS,
  district: DISTRICTS,
  commune: COMMUNES,
  fokontany: {},
};

/**
 * @internal The level whose codes have this length.
 *
 * @param length - A code length.
 * @returns The level, or `undefined` when no level has codes of that length.
 */
export function levelOfCodeLength(length: number): PlaceLevel | undefined {
  return PLACE_LEVELS.find((level) => CODE_LENGTHS[level] === length);
}

/**
 * @internal The level directly below.
 *
 * @param level - A level.
 * @returns The next level, or `undefined` for a fokontany.
 */
export function childLevelOf(level: PlaceLevel): PlaceLevel | undefined {
  return PLACE_LEVELS[PLACE_LEVELS.indexOf(level) + 1];
}

function nameOf(tables: PlaceTables, level: PlaceLevel, code: string): string {
  const name: string = Reflect.get(tables[level], code);
  return name;
}

/**
 * @internal A place without its parents.
 *
 * @param tables - The known places.
 * @param code - The code of an existing place.
 * @param level - Its level.
 * @returns The place.
 */
export function placeWithoutParents(tables: PlaceTables, code: string, level: PlaceLevel): Place {
  return { code, level, name: nameOf(tables, level, code) };
}

/**
 * @internal Builds a place and the places above it from its code and level.
 *
 * @param tables - The known places.
 * @param code - The code of an existing place.
 * @param level - Its level.
 * @returns The place with its parents.
 */
export function placeWithParents(
  tables: PlaceTables,
  code: string,
  level: PlaceLevel,
): PlaceWithParents {
  const parents = PLACE_LEVELS.filter((above) => CODE_LENGTHS[above] < CODE_LENGTHS[level]).map(
    (above) => placeWithoutParents(tables, code.slice(0, CODE_LENGTHS[above]), above),
  );
  return { ...placeWithoutParents(tables, code, level), parents };
}
