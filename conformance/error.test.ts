/** The generated error module is the same in every package, so its behaviour is checked once for all of them. */
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

type MalagasyAddressErrorClass = new (code: string, message: string) => Error & { code: string };

const packagesDir = fileURLToPath(new URL('../packages/', import.meta.url));
const packageNames = readdirSync(packagesDir);
const GENERATED_ERRORS = 'src/generated/error-codes.ts';
const modulePackageNames = packageNames.filter((name) =>
  existsSync(`${packagesDir}${name}/${GENERATED_ERRORS}`),
);
const ERROR_NAME = 'MalagasyAddressError';
const CODE = 'INVALID_FORMAT';
const OTHER_CODE = 'INVALID_TYPE';
const MESSAGE = 'too big';
const ENGLISH_MESSAGE = 'This value is not written in a format we can read.';
const FRENCH_MESSAGE = "Cette valeur n'est pas écrite dans un format lisible.";
const FRENCH = 'fr';
const BUG_MESSAGE = 'bug';
const SUCCESS_VALUE = 'value';

describe.each(packageNames)('@mdgascar/%s MalagasyAddressError', async (name) => {
  const { MalagasyAddressError } = (await import(`@mdgascar/${name}`)) as {
    MalagasyAddressError: MalagasyAddressErrorClass;
  };

  test('keeps the shared code and name', () => {
    const error = new MalagasyAddressError(CODE, MESSAGE);
    expect(error).toMatchObject({ name: ERROR_NAME, code: CODE, message: MESSAGE });
  });

  test('matches a MalagasyAddressError with instanceof', () => {
    expect(new MalagasyAddressError(OTHER_CODE, MESSAGE) instanceof MalagasyAddressError).toBe(
      true,
    );
  });

  test('does not match a plain Error', () => {
    expect(new Error(MESSAGE) instanceof MalagasyAddressError).toBe(false);
  });

  test('does not match an object that only looks like a MalagasyAddressError', () => {
    expect({ name: ERROR_NAME, code: OTHER_CODE } instanceof MalagasyAddressError).toBe(false);
  });
});

describe.each(packageNames)('@mdgascar/%s describeError', async (name) => {
  const { describeError } = (await import(`@mdgascar/${name}`)) as {
    describeError: (error: unknown, locale?: string) => string;
  };

  test('gives an English message by default', () => {
    expect(describeError(CODE)).toBe(ENGLISH_MESSAGE);
  });

  test('gives a French message on request', () => {
    expect(describeError(CODE, FRENCH)).toBe(FRENCH_MESSAGE);
  });

  test('takes an error as well as a code', () => {
    expect(describeError({ code: CODE })).toBe(describeError(CODE));
  });
});

describe.each(modulePackageNames)('@mdgascar/%s safeCall, tryCall and failWith', async (name) => {
  const { MalagasyAddressError, failWith, safeCall, tryCall } = (await import(
    `../packages/${name}/src/generated/error-codes.ts`
  )) as {
    MalagasyAddressError: MalagasyAddressErrorClass;
    failWith: (code: string, message: string) => { success: false; error: Error };
    safeCall: (run: () => unknown) => unknown;
    tryCall: (run: () => unknown) => unknown;
  };

  test('failWith carries the code and the message', () => {
    expect(failWith(CODE, MESSAGE)).toMatchObject({
      success: false,
      error: { name: ERROR_NAME, code: CODE, message: MESSAGE },
    });
  });

  test('safeCall returns the value of a call that worked', () => {
    expect(safeCall(() => SUCCESS_VALUE)).toEqual({ success: true, data: SUCCESS_VALUE });
  });

  test('safeCall returns the error of a call that threw a malagasy-address error', () => {
    const error = new MalagasyAddressError(CODE, MESSAGE);
    expect(
      safeCall(() => {
        throw error;
      }),
    ).toEqual({ success: false, error });
  });

  test('tryCall returns the value of a call that worked', () => {
    expect(tryCall(() => SUCCESS_VALUE)).toBe(SUCCESS_VALUE);
  });

  test('tryCall gives undefined for a call that threw a malagasy-address error', () => {
    expect(
      tryCall(() => {
        throw new MalagasyAddressError(CODE, MESSAGE);
      }),
    ).toBeUndefined();
  });

  test('an error that is not a malagasy-address error is thrown again', () => {
    expect(() =>
      safeCall(() => {
        throw new TypeError(BUG_MESSAGE);
      }),
    ).toThrow(TypeError);
  });
});
