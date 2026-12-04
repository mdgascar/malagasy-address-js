import { CORE_GEO, type GeoTables } from './geo.ts';
import { createPlaceBook, type PlaceBook } from './place-book.ts';
import { CODE_LENGTHS, CODE_PREFIX } from './generated/divisions.ts';
import { MalagasyAddressError } from './generated/error-codes.ts';
import { readPlaceCode } from './place-code.ts';
import { CORE_TABLES } from './places.ts';

/**
 * The fokontany of one commune: names numbered `001`, `002`, ... or, when the numbers are not
 * consecutive, the name of each number.
 */
export type FokontanyOfCommune = readonly string[] | Readonly<Record<string, string>>;

/**
 * The raw file of one region, `fokontany/MG11.json`: the fokontany of each commune, by commune code.
 *
 * @example
 * ```ts
 * const blob: RegionBlob = { MG11102430: ['Ankadinandriana', 'Ambohitrandriana'] };
 * ```
 */
export type RegionBlob = Readonly<Record<string, FokontanyOfCommune>>;

/**
 * The raw file of one region, `geo/MG11.json`: the latitude, longitude and area in km2 of each
 * fokontany, by code.
 *
 * @example
 * ```ts
 * const blob: GeoBlob = { MG11102430001: [-18.8, 47.4, 1.5] };
 * ```
 */
export type GeoBlob = Readonly<Record<string, readonly [number, number, number]>>;

/**
 * Gets a raw file of the package by its path: `fetchBlobReader` in a browser or on a server, or
 * your own function that reads the file from the disk.
 *
 * @example
 * ```ts
 * const read: BlobReader = async (path) => (await fetch(`/data/${path}`)).json();
 * ```
 */
export type BlobReader = (path: string) => Promise<RegionBlob | GeoBlob>;

/**
 * What to load.
 *
 * @example
 * ```ts
 * const options: LoadPlacesOptions = { read, regions: ['MG11'] };
 * ```
 */
export interface LoadPlacesOptions {
  /** Where the raw files come from. */
  readonly read: BlobReader;
  /** The codes of the regions whose fokontany to load; every region when left out. */
  readonly regions?: readonly string[];
}

const FOKONTANY_NUMBER_WIDTH = CODE_LENGTHS.fokontany - CODE_LENGTHS.commune;
const NOT_A_BLOB_MESSAGE =
  'A fokontany file must map commune codes to lists or maps of names, and a geo file must give each fokontany a latitude, a longitude and an area.';
const NOT_A_REGION_MESSAGE = `Expected the code of a region, such as ${CODE_PREFIX}11.`;

function regionCodeOf(input: string): string {
  const known = readPlaceCode(CORE_TABLES, input);
  if (!known.success) throw known.error;
  if (known.data.level !== 'region')
    throw new MalagasyAddressError('INVALID_FORMAT', NOT_A_REGION_MESSAGE);
  return known.data.code;
}

function isNumberedNames(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

function invalidBlob(): MalagasyAddressError {
  return new MalagasyAddressError('INVALID_FORMAT', NOT_A_BLOB_MESSAGE);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function expectName(name: unknown): string {
  if (typeof name !== 'string') throw invalidBlob();
  return name;
}

function fokontanyEntries(communeCode: string, value: unknown): [string, string][] {
  if (!isRecord(value)) throw invalidBlob();
  if (isNumberedNames(value)) {
    return value.map((name, index): [string, string] => [
      `${communeCode}${String(index + 1).padStart(FOKONTANY_NUMBER_WIDTH, '0')}`,
      expectName(name),
    ]);
  }
  return Object.entries(value).map(([number, name]): [string, string] => [
    `${communeCode}${number}`,
    expectName(name),
  ]);
}

const GEO_ENTRY_LENGTH = 3;

function isGeoEntry(value: unknown): value is readonly [number, number, number] {
  return (
    Array.isArray(value) &&
    value.length === GEO_ENTRY_LENGTH &&
    value.every((item) => typeof item === 'number')
  );
}

function geoEntries(blob: unknown): [string, readonly [number, number, number]][] {
  return blobEntries(blob).map(([code, value]) => {
    if (!isGeoEntry(value)) throw invalidBlob();
    return [code, value];
  });
}

function blobEntries(blob: unknown): [string, unknown][] {
  if (!isRecord(blob)) throw invalidBlob();
  return Object.entries(blob);
}

/**
 * Loads the fokontany of some regions and returns every place, fokontany included.
 *
 * The region, district and commune data is part of the package; the fokontany are raw files
 * read when you ask, so an app that needs one region does not carry the other 23.
 *
 * @param options - The reader and, optionally, the regions to load.
 * @returns An {@link PlaceBook} with the same functions as the package.
 * @throws {@link MalagasyAddressError} `INVALID_FORMAT` or `UNKNOWN_PLACE` for a region code that is not one.
 *
 * @example
 * ```ts
 * const read: BlobReader = async (path) => JSON.parse(await readFile(`./data/${path}`, 'utf8'));
 * const places = await loadPlaces({ read, regions: ['MG11'] });
 * places.searchPlaces('ankadinandriana', { level: 'fokontany' })[0]?.code; // 'MG11102430001'
 * ```
 */
export async function loadPlaces(options: LoadPlacesOptions): Promise<PlaceBook> {
  const regions = [
    ...new Set((options.regions ?? Object.keys(CORE_TABLES.region)).map(regionCodeOf)),
  ];
  const [blobs, geoBlobs] = await Promise.all([
    Promise.all(regions.map((code) => options.read(`fokontany/${code}.json`))),
    Promise.all(regions.map((code) => options.read(`geo/${code}.json`))),
  ]);
  const fokontany = Object.fromEntries(
    blobs.flatMap((blob) =>
      blobEntries(blob).flatMap(([communeCode, value]) => fokontanyEntries(communeCode, value)),
    ),
  );
  const fokontanyGeo = Object.fromEntries(geoBlobs.flatMap(geoEntries));
  if (Object.keys(fokontany).some((code) => !Object.hasOwn(fokontanyGeo, code))) {
    throw invalidBlob();
  }
  const geo: GeoTables = { ...CORE_GEO, fokontany: fokontanyGeo };
  return createPlaceBook({ ...CORE_TABLES, fokontany }, geo);
}
