/** address: spec data → lookup tables → TypeScript constants. */
import { constant, literal } from '../emit-literals.ts';

type PlaceEntry = readonly [string, string];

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
  readonly regions: readonly PlaceEntry[];
  readonly districts: readonly PlaceEntry[];
  readonly communes: readonly PlaceEntry[];
  readonly fokontany: Readonly<Record<string, unknown>>;
}

function namesByCode(name: string, entries: readonly PlaceEntry[]): string {
  const table = literal(Object.fromEntries(entries));
  return `/** @internal The name of each place, by code, in code order. */\nexport const ${name}: Readonly<Record<string, string>> = ${table};`;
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
  ];
}

/** The fokontany of each region, as the raw files published next to the code. */
export function blobs(data: PlacesData): { readonly path: string; readonly content: string }[] {
  return data.regions.map(([regionCode]) => {
    const communes = Object.entries(data.fokontany).filter(([communeCode]) =>
      communeCode.startsWith(regionCode),
    );
    return {
      path: `fokontany/${regionCode}.json`,
      content: JSON.stringify(Object.fromEntries(communes)),
    };
  });
}
