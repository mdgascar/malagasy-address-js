/** address: spec data → lookup tables → TypeScript constants. */
import { constant, literal } from '../emit-literals.ts';

type PlaceEntry = readonly [string, string];
type GeoEntry = readonly [number, number, number];
type GeoTable = Readonly<Record<string, GeoEntry>>;

interface PlacesData {
  readonly codePrefix: string;
  readonly pathSeparator: string;
  readonly limits: {
    readonly maxInputLength: number;
    readonly minSearchLength: number;
    readonly maxSearchResults: number;
  };
  readonly codeLengths: {
    readonly region: number;
    readonly district: number;
    readonly commune: number;
    readonly fokontany: number;
  };
  readonly earth: { readonly radiusKm: number; readonly distanceDecimals: number };
  readonly bounds: {
    readonly minLatitude: number;
    readonly maxLatitude: number;
    readonly minLongitude: number;
    readonly maxLongitude: number;
  };
  readonly geo: {
    readonly region: GeoTable;
    readonly district: GeoTable;
    readonly commune: GeoTable;
    readonly fokontany: GeoTable;
  };
  readonly regions: readonly PlaceEntry[];
  readonly districts: readonly PlaceEntry[];
  readonly communes: readonly PlaceEntry[];
  readonly fokontany: Readonly<Record<string, unknown>>;
}

function namesByCode(name: string, entries: readonly PlaceEntry[]): string {
  const table = literal(Object.fromEntries(entries));
  return `/** @internal The name of each place, by code, in code order. */\nexport const ${name}: Readonly<Record<string, string>> = ${table};`;
}

function geoByCode(name: string, table: GeoTable): string {
  return `/** @internal The latitude, longitude and area in km2 of each place, by code. */\nexport const ${name}: Readonly<Record<string, readonly [number, number, number]>> = ${literal(table)};`;
}

export function emit(data: PlacesData): string[] {
  return [
    constant('CODE_PREFIX', data.codePrefix),
    constant('PATH_SEPARATOR', data.pathSeparator),
    constant('MAX_INPUT_LENGTH', data.limits.maxInputLength),
    constant('MIN_SEARCH_LENGTH', data.limits.minSearchLength),
    constant('MAX_SEARCH_RESULTS', data.limits.maxSearchResults),
    constant('CODE_LENGTHS', data.codeLengths, 'How many characters the code of each level has.'),
    namesByCode('REGIONS', data.regions),
    namesByCode('DISTRICTS', data.districts),
    namesByCode('COMMUNES', data.communes),
    constant('EARTH_RADIUS_KM', data.earth.radiusKm),
    constant('DISTANCE_DECIMALS', data.earth.distanceDecimals),
    constant('BOUNDS', data.bounds, 'The box around Madagascar, in degrees.'),
    geoByCode('REGIONS_GEO', data.geo.region),
    geoByCode('DISTRICTS_GEO', data.geo.district),
    geoByCode('COMMUNES_GEO', data.geo.commune),
  ];
}

/** The fokontany of each region and their points and areas, as the raw files published next to the code. */
export function blobs(data: PlacesData): { readonly path: string; readonly content: string }[] {
  return data.regions.flatMap(([regionCode]) => {
    const communes = Object.entries(data.fokontany).filter(([communeCode]) =>
      communeCode.startsWith(regionCode),
    );
    const geo = Object.entries(data.geo.fokontany).filter(([code]) => code.startsWith(regionCode));
    return [
      {
        path: `fokontany/${regionCode}.json`,
        content: JSON.stringify(Object.fromEntries(communes)),
      },
      { path: `geo/${regionCode}.json`, content: JSON.stringify(Object.fromEntries(geo)) },
    ];
  });
}
