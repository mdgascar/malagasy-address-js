import { describe, expect, test, vi } from 'vitest';
import {
  MalagasyAddressError,
  distanceBetween,
  findPlace,
  formatPlace,
  listPlaces,
  locatePlace,
  nearestPlace,
  safeFindPlace,
  safeLocatePlace,
  searchPlaces,
  tryFindPlace,
  type SearchOptions,
} from '../src/index.ts';
import { MAX_INPUT_LENGTH, MAX_SEARCH_RESULTS } from '../src/generated/divisions.ts';
import {
  fetchBlobReader,
  loadPlaces,
  type BlobReader,
  type GeoBlob,
  type PlaceLevel,
  type RegionBlob,
} from '../src/index.ts';
import { fileBlobReader } from '../../../conformance/file-blob-reader.ts';

const REGION_CODE = 'MG11';
const REGION_NAME = 'Analamanga';
const DISTRICT_CODE = 'MG11102';
const COMMUNE_CODE = 'MG11102430';
const COMMUNE_NAME = 'Ankadinandriana';
const FOKONTANY_CODE = 'MG11102430001';
const UNKNOWN_REGION_CODE = 'MG99';
const NOT_A_CODE = 'xyz';
const DISTRICT_NAME_WITH_HYPHEN = 'antananarivo-avaradrano';
const COMMUNE_NAME_WITH_ACCENT = 'ÀNKADINANDRIANÀ';
const FIRST_ARRONDISSEMENT = '1er Arrondissement';
const COMMON_FOKONTANY_NAME = 'Tanambao';
const NO_MATCH = 'zzzz';
const ONE_LETTER = 'a';
const NOT_A_LEVEL = 'town';
const REGION_COUNT = 24;
const DISTRICTS_IN_ANALAMANGA = 13;
const NOT_TEXT = 11102;
const DISTRICT_NAME = 'Antananarivo Avaradrano';
const RANKED_TEXT = 'avaradrano';
const EXACT_TEXT = 'tsiroanomandidy';
const EXACT_NAME = 'Tsiroanomandidy';
const RANKED_WORD_START_NAME = 'Antananarivo Avaradrano';
const RANKED_INSIDE_NAME = 'Manjakavaradrano';

function codeOf(error: unknown): unknown {
  return error instanceof MalagasyAddressError ? error.code : error;
}

function thrownCode(call: () => unknown): unknown {
  try {
    call();
  } catch (error) {
    return codeOf(error);
  }
  return undefined;
}

describe('findPlace', () => {
  test('returns the place with its parents from the region down', () => {
    const place = findPlace(COMMUNE_CODE);

    expect(place.level).toBe('commune');
    expect(place.parents.map((parent) => parent.code)).toEqual([REGION_CODE, DISTRICT_CODE]);
    expect(place.parents[0]?.name).toBe(REGION_NAME);
  });

  test('a fokontany is not known until its region is loaded', () => {
    expect(thrownCode(() => findPlace(FOKONTANY_CODE))).toBe('UNKNOWN_PLACE');
  });

  test('reads the code in any letter case with spaces around it', () => {
    expect(findPlace(' mg11102 ').code).toBe(DISTRICT_CODE);
  });

  test('throws UNKNOWN_PLACE, INVALID_FORMAT and INVALID_TYPE', () => {
    expect(thrownCode(() => findPlace(UNKNOWN_REGION_CODE))).toBe('UNKNOWN_PLACE');
    expect(thrownCode(() => findPlace(NOT_A_CODE))).toBe('INVALID_FORMAT');
    expect(thrownCode(() => findPlace('M'.repeat(MAX_INPUT_LENGTH + 1)))).toBe('INVALID_FORMAT');
    expect(thrownCode(() => findPlace(NOT_TEXT as unknown as string))).toBe('INVALID_TYPE');
  });

  test('tryFindPlace gives undefined instead of throwing', () => {
    expect(tryFindPlace(REGION_CODE)?.name).toBe(REGION_NAME);
    expect(tryFindPlace(UNKNOWN_REGION_CODE)).toBeUndefined();
  });

  test('safeFindPlace gives the reason', () => {
    expect(safeFindPlace(REGION_CODE).success).toBe(true);
    const failed = safeFindPlace(UNKNOWN_REGION_CODE);
    expect(!failed.success && failed.error.code).toBe('UNKNOWN_PLACE');
  });
});

describe('listPlaces', () => {
  test('lists every region when no parent is given', () => {
    expect(listPlaces()).toHaveLength(REGION_COUNT);
    expect(listPlaces(null)).toHaveLength(REGION_COUNT);
  });

  test('lists the direct children of a place', () => {
    const districts = listPlaces(REGION_CODE);

    expect(districts).toHaveLength(DISTRICTS_IN_ANALAMANGA);
    expect(districts[0]).toEqual({
      code: DISTRICT_CODE,
      level: 'district',
      name: 'Antananarivo Avaradrano',
    });
  });

  test('a commune has no children until its region is loaded', () => {
    expect(listPlaces(COMMUNE_CODE)).toEqual([]);
  });

  test('throws for an unknown parent', () => {
    expect(thrownCode(() => listPlaces(UNKNOWN_REGION_CODE))).toBe('UNKNOWN_PLACE');
  });
});

describe('searchPlaces', () => {
  test('ignores case, accents and punctuation', () => {
    for (const text of [COMMUNE_NAME_WITH_ACCENT, COMMUNE_NAME.toUpperCase()]) {
      expect(searchPlaces(text).map((place) => place.code)).toContain(COMMUNE_CODE);
    }
    expect(searchPlaces(DISTRICT_NAME_WITH_HYPHEN)[0]?.code).toBe(DISTRICT_CODE);
  });

  test('can be limited to one level', () => {
    const communes = searchPlaces(COMMUNE_NAME, { level: 'commune' });

    expect(communes.every((place) => place.level === 'commune')).toBe(true);
    expect(searchPlaces(FIRST_ARRONDISSEMENT, { level: 'district' })[0]?.level).toBe('district');
  });

  test('ranks the exact name before the names that start with it', () => {
    const names = searchPlaces(EXACT_TEXT).map((place) => place.name);

    expect(names[0]).toBe(EXACT_NAME);
    expect(names.slice(1).every((name) => name.startsWith(EXACT_NAME))).toBe(true);
  });

  test('ranks the start of a word before a match in the middle', () => {
    const names = searchPlaces(RANKED_TEXT).map((place) => place.name);

    expect(names.indexOf(RANKED_WORD_START_NAME)).toBeLessThan(names.indexOf(RANKED_INSIDE_NAME));
  });

  test('puts the shorter name first inside a rank', () => {
    const starting = searchPlaces(EXACT_TEXT)
      .map((place) => place.name)
      .filter((name) => name.toLowerCase().startsWith(EXACT_TEXT));
    const lengths = starting.map((name) => name.length);

    expect(lengths).toEqual([...lengths].sort((left, right) => left - right));
  });

  test('puts the lower code first when names are equally good', () => {
    const codes = searchPlaces(COMMUNE_NAME)
      .filter((place) => place.name === COMMUNE_NAME)
      .map((place) => place.code);

    expect(codes).toEqual([...codes].sort());
  });

  test('keeps the best matches when it caps the results', async () => {
    const places = await loadPlaces({ read: fileBlobReader() });
    const names = places.searchPlaces(COMMON_FOKONTANY_NAME).map((place) => place.name);

    expect(names).toHaveLength(MAX_SEARCH_RESULTS);
    expect(names.every((name) => name === COMMON_FOKONTANY_NAME)).toBe(true);
  });

  test('keeps only the places below a code', () => {
    const found = searchPlaces(COMMUNE_NAME, { within: DISTRICT_CODE });

    expect(found.map((place) => place.code)).toEqual([COMMUNE_CODE]);
    expect(searchPlaces(COMMUNE_NAME, { within: ` ${DISTRICT_CODE.toLowerCase()} ` })).toEqual(
      found,
    );
  });

  test('finds nothing when a place is not below the code', () => {
    expect(searchPlaces(REGION_NAME, { within: REGION_CODE })).toEqual([]);
    expect(searchPlaces(REGION_NAME, { within: DISTRICT_CODE })).toEqual([]);
    expect(searchPlaces(REGION_NAME, { level: 'region', within: DISTRICT_CODE })).toEqual([]);
  });

  test('finds nothing without an error', () => {
    expect(searchPlaces(NO_MATCH)).toEqual([]);
  });

  test('throws for a text that is too short, too long or not text', () => {
    expect(thrownCode(() => searchPlaces(ONE_LETTER))).toBe('INVALID_FORMAT');
    expect(thrownCode(() => searchPlaces(ONE_LETTER.repeat(MAX_INPUT_LENGTH + 1)))).toBe(
      'INVALID_FORMAT',
    );
    expect(thrownCode(() => searchPlaces(NOT_TEXT as unknown as string))).toBe('INVALID_TYPE');
  });

  test('throws for an unknown level, an unknown option or a bad within code', () => {
    const search = (options: unknown): unknown =>
      thrownCode(() => searchPlaces(COMMUNE_NAME, options as SearchOptions));

    expect(search({ level: NOT_A_LEVEL })).toBe('INVALID_FORMAT');
    expect(search({ zone: REGION_CODE })).toBe('INVALID_FORMAT');
    expect(search({ within: NOT_A_CODE })).toBe('INVALID_FORMAT');
    expect(search({ within: UNKNOWN_REGION_CODE })).toBe('UNKNOWN_PLACE');
    expect(search({ within: NOT_TEXT })).toBe('INVALID_TYPE');
  });

  test('throws INVALID_TYPE when the options are not an object', () => {
    const search = (options: unknown): unknown =>
      thrownCode(() => searchPlaces(COMMUNE_NAME, options as SearchOptions));

    expect(search('commune')).toBe('INVALID_TYPE');
    expect(search(null)).toBe('INVALID_TYPE');
    expect(search([])).toBe('INVALID_TYPE');
  });
});

describe('formatPlace', () => {
  test('writes the name, then each parent up to the region', () => {
    expect(formatPlace(REGION_CODE)).toBe(REGION_NAME);
    expect(formatPlace(COMMUNE_CODE)).toBe(`${COMMUNE_NAME}, ${DISTRICT_NAME}, ${REGION_NAME}`);
  });

  test('reads the code in any letter case', () => {
    expect(formatPlace(DISTRICT_CODE.toLowerCase())).toBe(`${DISTRICT_NAME}, ${REGION_NAME}`);
  });

  test('throws UNKNOWN_PLACE, INVALID_FORMAT and INVALID_TYPE', () => {
    expect(thrownCode(() => formatPlace(UNKNOWN_REGION_CODE))).toBe('UNKNOWN_PLACE');
    expect(thrownCode(() => formatPlace(NOT_A_CODE))).toBe('INVALID_FORMAT');
    expect(thrownCode(() => formatPlace(NOT_TEXT as unknown as string))).toBe('INVALID_TYPE');
  });
});

describe('loadPlaces', () => {
  const FOKONTANY_NAME = 'Ankadinandriana';
  const UNKNOWN_REGION_CODE_FOR_LOAD = 'MG99';
  const COMMUNE_CODE_AS_REGION = 'MG11102';
  const OTHER_REGION_CODE = 'MG12';
  const URL_BASE = 'https://example.com/data/';
  const FAILED_STATUS = 404;
  const SECOND_NUMBER = '005';
  const SECOND_NAME = 'Fifth';
  const FIRST_NAME = 'First';
  const MADE_UP_COMMUNE = 'MG11102430';
  const NOT_JSON = '<html>not found</html>';
  const MADE_UP_LATITUDE = -18.8;
  const MADE_UP_LONGITUDE = 47.4;
  const MADE_UP_AREA = 1.5;
  const TWO_NUMBERS = [MADE_UP_LATITUDE, MADE_UP_LONGITUDE];
  const THREE_WITH_NAME = [MADE_UP_LATITUDE, MADE_UP_LONGITUDE, FIRST_NAME];
  const MADE_UP_GEO = [MADE_UP_LATITUDE, MADE_UP_LONGITUDE, MADE_UP_AREA] as const;

  test('adds the fokontany of the loaded regions to every function', async () => {
    const places = await loadPlaces({ read: fileBlobReader(), regions: [REGION_CODE] });

    expect(places.findPlace(FOKONTANY_CODE).name).toBe(FOKONTANY_NAME);
    expect(places.findPlace(FOKONTANY_CODE).parents.map((parent) => parent.code)).toEqual([
      REGION_CODE,
      DISTRICT_CODE,
      COMMUNE_CODE,
    ]);
    expect(places.tryFindPlace(FOKONTANY_CODE)?.level).toBe('fokontany');
    expect(places.safeFindPlace(FOKONTANY_CODE).success).toBe(true);
    expect(places.listPlaces(COMMUNE_CODE)[0]?.code).toBe(FOKONTANY_CODE);
    expect(places.searchPlaces(FOKONTANY_NAME, { level: 'fokontany' })[0]?.level).toBe('fokontany');
    expect(places.listPlaces(FOKONTANY_CODE)).toEqual([]);
  });

  test('knows nothing of a region that was not loaded', async () => {
    const places = await loadPlaces({ read: fileBlobReader(), regions: [OTHER_REGION_CODE] });

    expect(places.tryFindPlace(FOKONTANY_CODE)).toBeUndefined();
  });

  test('reads each region once and numbers the fokontany of a commune', async () => {
    const paths: string[] = [];
    const read: BlobReader = (path) => {
      paths.push(path);
      const names: RegionBlob = {
        [MADE_UP_COMMUNE]: [FIRST_NAME],
        MG11102440: { [SECOND_NUMBER]: SECOND_NAME },
      };
      const geo: GeoBlob = {
        [`${MADE_UP_COMMUNE}001`]: MADE_UP_GEO,
        [`MG11102440${SECOND_NUMBER}`]: MADE_UP_GEO,
      };
      return Promise.resolve(path.startsWith('geo/') ? geo : names);
    };

    const places = await loadPlaces({
      read,
      regions: [REGION_CODE, REGION_CODE.toLowerCase()],
    });

    expect(paths).toEqual([`fokontany/${REGION_CODE}.json`, `geo/${REGION_CODE}.json`]);
    expect(places.findPlace(`${MADE_UP_COMMUNE}001`).name).toBe(FIRST_NAME);
    expect(places.findPlace(`MG11102440${SECOND_NUMBER}`).name).toBe(SECOND_NAME);
    expect(places.locatePlace(`${MADE_UP_COMMUNE}001`).areaKm2).toBe(MADE_UP_GEO[2]);
  });

  test('rejects a code that is not the code of a region', async () => {
    await expect(
      loadPlaces({ read: fileBlobReader(), regions: [UNKNOWN_REGION_CODE_FOR_LOAD] }),
    ).rejects.toMatchObject({ code: 'UNKNOWN_PLACE' });
    await expect(
      loadPlaces({ read: fileBlobReader(), regions: [COMMUNE_CODE_AS_REGION] }),
    ).rejects.toMatchObject({ code: 'INVALID_FORMAT' });
  });

  test('fetchBlobReader reads a file from a URL and fails on a bad status', async () => {
    const blob: RegionBlob = { [MADE_UP_COMMUNE]: [FIRST_NAME] };
    const urls: string[] = [];
    vi.stubGlobal('fetch', (url: URL) => {
      urls.push(url.href);
      return Promise.resolve(
        url.pathname.endsWith(`${REGION_CODE}.json`)
          ? Response.json(blob)
          : new Response(null, { status: FAILED_STATUS }),
      );
    });

    const read = fetchBlobReader(URL_BASE);

    await expect(read(`fokontany/${REGION_CODE}.json`)).resolves.toEqual(blob);
    await expect(read(`fokontany/${OTHER_REGION_CODE}.json`)).rejects.toThrow(
      String(FAILED_STATUS),
    );
    expect(urls[0]).toBe(`${URL_BASE}fokontany/${REGION_CODE}.json`);
    vi.unstubAllGlobals();
  });
  test.each([
    ['a file that is not an object', null, {}],
    ['a commune that is not a list or a map', { [MADE_UP_COMMUNE]: null }, {}],
    ['a fokontany name that is not text', { [MADE_UP_COMMUNE]: [FIRST_NAME, NOT_TEXT] }, {}],
    ['a geo file that is not an object', { [MADE_UP_COMMUNE]: [FIRST_NAME] }, null],
    [
      'a geo entry that is not three numbers',
      { [MADE_UP_COMMUNE]: [FIRST_NAME] },
      { [`${MADE_UP_COMMUNE}001`]: TWO_NUMBERS },
    ],
    [
      'a geo entry with a name in it',
      { [MADE_UP_COMMUNE]: [FIRST_NAME] },
      { [`${MADE_UP_COMMUNE}001`]: THREE_WITH_NAME },
    ],
    ['a fokontany without a point', { [MADE_UP_COMMUNE]: [FIRST_NAME] }, {}],
  ])('rejects %s with INVALID_FORMAT', async (_description, names, geo) => {
    const read = (path: string) =>
      Promise.resolve((path.startsWith('geo/') ? geo : names) as RegionBlob);

    await expect(loadPlaces({ read, regions: [REGION_CODE] })).rejects.toMatchObject({
      code: 'INVALID_FORMAT',
    });
  });

  test('fetchBlobReader rejects a file that is not JSON with INVALID_FORMAT', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(NOT_JSON)));

    await expect(fetchBlobReader(URL_BASE)(`fokontany/${REGION_CODE}.json`)).rejects.toMatchObject({
      code: 'INVALID_FORMAT',
    });
    vi.unstubAllGlobals();
  });
});

describe('points, areas and distances', () => {
  const LATITUDE_IN_ANALAMANGA = -18.9;
  const LONGITUDE_IN_ANALAMANGA = 47.52;
  const LATITUDE_OF_PARIS = 48.85;
  const LONGITUDE_OF_PARIS = 2.35;
  const LATITUDE_TOO_HIGH = 91;
  const LONGITUDE_TOO_HIGH = 181;
  const NOT_A_NUMBER = 'x';
  const NOT_FINITE = Number.POSITIVE_INFINITY;
  const FOKONTANY_NAME_FOR_GEO = 'Ankadinandriana';
  const ANOTHER_REGION_CODE = 'MG12';

  test('locates a place by its code in any case', () => {
    const location = locatePlace(` ${REGION_CODE.toLowerCase()} `);

    expect(Object.keys(location)).toEqual(['latitude', 'longitude', 'areaKm2']);
    expect(location.areaKm2).toBeGreaterThan(0);
  });

  test('safeLocatePlace reports the reason instead of throwing', () => {
    expect(safeLocatePlace(REGION_CODE).success).toBe(true);
    expect(safeLocatePlace(UNKNOWN_REGION_CODE)).toMatchObject({
      success: false,
      error: { code: 'UNKNOWN_PLACE' },
    });
  });

  test('locatePlace throws the errors of findPlace', () => {
    expect(thrownCode(() => locatePlace(NOT_A_CODE))).toBe('INVALID_FORMAT');
    expect(thrownCode(() => locatePlace(UNKNOWN_REGION_CODE))).toBe('UNKNOWN_PLACE');
    expect(thrownCode(() => locatePlace(NOT_TEXT as unknown as string))).toBe('INVALID_TYPE');
  });

  test('the distance of a place to itself is zero and of two places is symmetric', () => {
    expect(distanceBetween(DISTRICT_CODE, DISTRICT_CODE)).toBe(0);
    expect(distanceBetween(REGION_CODE, ANOTHER_REGION_CODE)).toBeGreaterThan(0);
    expect(distanceBetween(REGION_CODE, ANOTHER_REGION_CODE)).toBe(
      distanceBetween(ANOTHER_REGION_CODE, REGION_CODE),
    );
  });

  test('distanceBetween checks both codes', () => {
    expect(thrownCode(() => distanceBetween(NOT_A_CODE, REGION_CODE))).toBe('INVALID_FORMAT');
    expect(thrownCode(() => distanceBetween(REGION_CODE, UNKNOWN_REGION_CODE))).toBe(
      'UNKNOWN_PLACE',
    );
  });

  test('finds the nearest place of a level with its parents', () => {
    const place = nearestPlace(LATITUDE_IN_ANALAMANGA, LONGITUDE_IN_ANALAMANGA, 'commune');

    expect(place.level).toBe('commune');
    expect(place.parents.map((parent) => parent.level)).toEqual(['region', 'district']);
  });

  test('the point of a place is nearest to that place', () => {
    const { latitude, longitude } = locatePlace(COMMUNE_CODE);

    expect(nearestPlace(latitude, longitude, 'commune').code).toBe(COMMUNE_CODE);
  });

  test.each([
    [
      'a latitude that is not a number',
      [NOT_A_NUMBER, LONGITUDE_IN_ANALAMANGA, 'region'],
      'INVALID_TYPE',
    ],
    [
      'a longitude that is not finite',
      [LATITUDE_IN_ANALAMANGA, NOT_FINITE, 'region'],
      'INVALID_TYPE',
    ],
    [
      'a level that is not text',
      [LATITUDE_IN_ANALAMANGA, LONGITUDE_IN_ANALAMANGA, NOT_TEXT],
      'INVALID_TYPE',
    ],
    [
      'an unknown level',
      [LATITUDE_IN_ANALAMANGA, LONGITUDE_IN_ANALAMANGA, NOT_A_LEVEL],
      'INVALID_FORMAT',
    ],
    [
      'a latitude out of range',
      [LATITUDE_TOO_HIGH, LONGITUDE_IN_ANALAMANGA, 'region'],
      'OUT_OF_RANGE',
    ],
    [
      'a longitude out of range',
      [LATITUDE_IN_ANALAMANGA, LONGITUDE_TOO_HIGH, 'region'],
      'OUT_OF_RANGE',
    ],
    [
      'a point outside Madagascar',
      [LATITUDE_OF_PARIS, LONGITUDE_OF_PARIS, 'region'],
      'OUT_OF_RANGE',
    ],
    [
      'fokontany that are not loaded',
      [LATITUDE_IN_ANALAMANGA, LONGITUDE_IN_ANALAMANGA, 'fokontany'],
      'UNKNOWN_PLACE',
    ],
  ])('nearestPlace rejects %s', (_description, query, code) => {
    const [latitude, longitude, level] = query as [number, number, PlaceLevel];

    expect(thrownCode(() => nearestPlace(latitude, longitude, level))).toBe(code);
  });

  test('a loaded book has the same functions with the fokontany', async () => {
    const places = await loadPlaces({ read: fileBlobReader(), regions: [REGION_CODE] });
    const { latitude, longitude } = places.locatePlace(FOKONTANY_CODE);

    expect(places.nearestPlace(latitude, longitude, 'fokontany').code).toBe(FOKONTANY_CODE);
    expect(places.nearestPlace(latitude, longitude, 'fokontany').name).toBe(FOKONTANY_NAME_FOR_GEO);
    expect(places.distanceBetween(FOKONTANY_CODE, COMMUNE_CODE)).toBeGreaterThanOrEqual(0);
    expect(thrownCode(() => places.locatePlace(UNKNOWN_REGION_CODE))).toBe('UNKNOWN_PLACE');
  });
});
