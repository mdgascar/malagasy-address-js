import { describe, expect, test, vi } from 'vitest';
import {
  MalagasyAddressError,
  findPlace,
  listPlaces,
  safeFindPlace,
  searchPlaces,
  tryFindPlace,
  type PlaceLevel,
} from '../src/index.ts';
import { MAX_INPUT_LENGTH, MAX_SEARCH_RESULTS } from '../src/generated/divisions.ts';
import { fetchBlobReader, loadPlaces, type BlobReader, type RegionBlob } from '../src/index.ts';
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
    expect(searchPlaces(COMMUNE_NAME, 'commune').every((place) => place.level === 'commune')).toBe(
      true,
    );
    expect(searchPlaces(FIRST_ARRONDISSEMENT, 'district')[0]?.level).toBe('district');
  });

  test('caps the results and keeps code order', async () => {
    const places = await loadPlaces({ read: fileBlobReader() });
    const codes = places.searchPlaces(COMMON_FOKONTANY_NAME).map((place) => place.code);

    expect(codes).toHaveLength(MAX_SEARCH_RESULTS);
    expect(codes).toEqual([...codes].sort());
  });

  test('finds nothing without an error', () => {
    expect(searchPlaces(NO_MATCH)).toEqual([]);
  });

  test('throws for a text that is too short, too long, not text, or an unknown level', () => {
    expect(thrownCode(() => searchPlaces(ONE_LETTER))).toBe('INVALID_FORMAT');
    expect(thrownCode(() => searchPlaces(ONE_LETTER.repeat(MAX_INPUT_LENGTH + 1)))).toBe(
      'INVALID_FORMAT',
    );
    expect(thrownCode(() => searchPlaces(NOT_TEXT as unknown as string))).toBe('INVALID_TYPE');
    expect(thrownCode(() => searchPlaces(COMMUNE_NAME, NOT_A_LEVEL as unknown as PlaceLevel))).toBe(
      'INVALID_FORMAT',
    );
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
    expect(places.searchPlaces(FOKONTANY_NAME, 'fokontany')[0]?.level).toBe('fokontany');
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
      const blob: RegionBlob = {
        [MADE_UP_COMMUNE]: [FIRST_NAME],
        MG11102440: { [SECOND_NUMBER]: SECOND_NAME },
      };
      return Promise.resolve(blob);
    };

    const places = await loadPlaces({
      read,
      regions: [REGION_CODE, REGION_CODE.toLowerCase()],
    });

    expect(paths).toEqual([`fokontany/${REGION_CODE}.json`]);
    expect(places.findPlace(`${MADE_UP_COMMUNE}001`).name).toBe(FIRST_NAME);
    expect(places.findPlace(`MG11102440${SECOND_NUMBER}`).name).toBe(SECOND_NAME);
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
    ['a file that is not an object', null],
    ['a commune that is not a list or a map', { [MADE_UP_COMMUNE]: null }],
    ['a fokontany name that is not text', { [MADE_UP_COMMUNE]: [FIRST_NAME, NOT_TEXT] }],
  ])('rejects %s with INVALID_FORMAT', async (_description, blob) => {
    const read = () => Promise.resolve(blob as RegionBlob);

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
