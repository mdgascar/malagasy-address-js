import {
  BOUNDS,
  COMMUNES_GEO,
  DISTANCE_DECIMALS,
  DISTRICTS_GEO,
  EARTH_RADIUS_KM,
  REGIONS_GEO,
} from './generated/divisions.ts';
import { failWith, type SafeParseResult } from './generated/error-codes.ts';
import { readPlaceCode } from './place-code.ts';
import {
  PLACE_LEVELS,
  placeWithParents,
  type PlaceLevel,
  type PlaceTables,
  type PlaceWithParents,
} from './places.ts';

/**
 * Where a place is and how big it is.
 *
 * @example
 * ```ts
 * const location: PlaceLocation = { latitude: -18.9, longitude: 47.52, areaKm2: 100 };
 * ```
 */
export interface PlaceLocation {
  /** Latitude in degrees, north positive. */
  readonly latitude: number;
  /** Longitude in degrees, east positive. */
  readonly longitude: number;
  /** Area in square kilometres. */
  readonly areaKm2: number;
}

/** @internal The latitude, longitude and area of each known place, by level and code. */
export type GeoTables = Readonly<
  Record<PlaceLevel, Readonly<Record<string, readonly [number, number, number]>>>
>;

/** @internal The points and areas that are always there: every level but the fokontany. */
export const CORE_GEO: GeoTables = {
  region: REGIONS_GEO,
  district: DISTRICTS_GEO,
  commune: COMMUNES_GEO,
  fokontany: {},
};

const HALF_TURN_DEGREES = 180;
const DEGREES_TO_RADIANS = Math.PI / HALF_TURN_DEGREES;
const DECIMAL_BASE = 10;
const HALF = 2;
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = HALF_TURN_DEGREES;
const NOT_A_NUMBER_MESSAGE = 'Expected the latitude and the longitude as finite numbers.';
const NOT_A_LEVEL_TYPE_MESSAGE = 'Expected the level as a string.';
const NOT_A_LEVEL_MESSAGE = `Expected a level: ${PLACE_LEVELS.join(', ')}.`;
const OUT_OF_RANGE_MESSAGE = `Latitude is from -${String(MAX_LATITUDE)} to ${String(MAX_LATITUDE)} and longitude from -${String(MAX_LONGITUDE)} to ${String(MAX_LONGITUDE)}.`;
const OUTSIDE_MADAGASCAR_MESSAGE = `The point is outside Madagascar (latitude ${String(BOUNDS.minLatitude)} to ${String(BOUNDS.maxLatitude)}, longitude ${String(BOUNDS.minLongitude)} to ${String(BOUNDS.maxLongitude)}).`;
const NO_PLACES_LOADED_MESSAGE =
  'No place of this level is loaded: use loadPlaces for the fokontany.';

interface Point {
  readonly latitude: number;
  readonly longitude: number;
}

function toLocation(entry: readonly [number, number, number]): PlaceLocation {
  return { latitude: entry[0], longitude: entry[1], areaKm2: entry[2] };
}

function locationOf(geo: GeoTables, level: PlaceLevel, code: string): PlaceLocation {
  const entry: readonly [number, number, number] = Reflect.get(geo[level], code);
  return toLocation(entry);
}

function rawDistanceKm(from: Point, to: Point): number {
  const fromLatitude = from.latitude * DEGREES_TO_RADIANS;
  const toLatitude = to.latitude * DEGREES_TO_RADIANS;
  const halfLongitude = ((to.longitude - from.longitude) * DEGREES_TO_RADIANS) / HALF;
  const halfLatitude = (toLatitude - fromLatitude) / HALF;
  const chord =
    Math.sin(halfLatitude) ** HALF +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(halfLongitude) ** HALF;
  return HALF * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(chord), Math.sqrt(1 - chord));
}

function roundHalfUp(value: number): number {
  const factor = DECIMAL_BASE ** DISTANCE_DECIMALS;
  return Math.round(value * factor) / factor;
}

/**
 * @internal Finds where a place is and how big it is, without throwing.
 *
 * @param tables - The known places.
 * @param geo - Their points and areas.
 * @param input - The code, or any value.
 * @returns The location, or the reason the code was rejected.
 */
export function safeLocateIn(
  tables: PlaceTables,
  geo: GeoTables,
  input: unknown,
): SafeParseResult<PlaceLocation> {
  const known = readPlaceCode(tables, input);
  return known.success
    ? { success: true, data: locationOf(geo, known.data.level, known.data.code) }
    : known;
}

/**
 * @internal The distance in km between two places, without throwing.
 *
 * @param tables - The known places.
 * @param geo - Their points and areas.
 * @param codes - The two codes.
 * @returns The distance rounded to metres, or the reason a code was rejected.
 */
export function safeDistanceIn(
  tables: PlaceTables,
  geo: GeoTables,
  codes: readonly [unknown, unknown],
): SafeParseResult<number> {
  const from = safeLocateIn(tables, geo, codes[0]);
  if (!from.success) return from;
  const to = safeLocateIn(tables, geo, codes[1]);
  return to.success ? { success: true, data: roundHalfUp(rawDistanceKm(from.data, to.data)) } : to;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readPoint(latitude: unknown, longitude: unknown): SafeParseResult<Point> {
  if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) {
    return failWith('INVALID_TYPE', NOT_A_NUMBER_MESSAGE);
  }
  const point = { latitude, longitude };
  if (Math.abs(point.latitude) > MAX_LATITUDE || Math.abs(point.longitude) > MAX_LONGITUDE) {
    return failWith('OUT_OF_RANGE', OUT_OF_RANGE_MESSAGE);
  }
  const isInsideMadagascar =
    point.latitude >= BOUNDS.minLatitude &&
    point.latitude <= BOUNDS.maxLatitude &&
    point.longitude >= BOUNDS.minLongitude &&
    point.longitude <= BOUNDS.maxLongitude;
  return isInsideMadagascar
    ? { success: true, data: point }
    : failWith('OUT_OF_RANGE', OUTSIDE_MADAGASCAR_MESSAGE);
}

function readLevel(level: unknown): SafeParseResult<PlaceLevel> {
  if (typeof level !== 'string') return failWith('INVALID_TYPE', NOT_A_LEVEL_TYPE_MESSAGE);
  const known = PLACE_LEVELS.find((candidate) => candidate === level);
  return known === undefined
    ? failWith('INVALID_FORMAT', NOT_A_LEVEL_MESSAGE)
    : { success: true, data: known };
}

function nearestCode(geo: GeoTables, level: PlaceLevel, point: Point): string | undefined {
  let best: { readonly code: string; readonly distance: number } | undefined;
  for (const code of Object.keys(geo[level])) {
    const distance = rawDistanceKm(point, locationOf(geo, level, code));
    if (best === undefined || distance < best.distance) best = { code, distance };
  }
  return best?.code;
}

/**
 * @internal Finds the place of a level whose point is nearest to a point, without throwing.
 *
 * @param tables - The known places.
 * @param geo - Their points and areas.
 * @param query - The latitude, the longitude and the level, as given.
 * @returns The place with its parents, or the reason the query was rejected.
 */
export function safeNearestIn(
  tables: PlaceTables,
  geo: GeoTables,
  query: readonly [unknown, unknown, unknown],
): SafeParseResult<PlaceWithParents> {
  const point = readPoint(query[0], query[1]);
  if (!point.success) return point;
  const level = readLevel(query[2]);
  if (!level.success) return level;
  const code = nearestCode(geo, level.data, point.data);
  return code === undefined
    ? failWith('UNKNOWN_PLACE', NO_PLACES_LOADED_MESSAGE)
    : { success: true, data: placeWithParents(tables, code, level.data) };
}
