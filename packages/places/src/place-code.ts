import { CODE_PREFIX, MAX_INPUT_LENGTH } from './generated/divisions.ts';
import { failWith, type SafeParseResult } from './generated/error-codes.ts';
import { levelOfCodeLength, type PlaceLevel, type PlaceTables } from './places.ts';

const NOT_TEXT_MESSAGE = 'Expected the place code as a string.';
const TOO_LONG_MESSAGE = `Place codes are at most ${String(MAX_INPUT_LENGTH)} characters.`;
const NOT_A_CODE_MESSAGE = `Expected a place code such as ${CODE_PREFIX}11 or ${CODE_PREFIX}11102.`;
const CODE_SHAPE = new RegExp(`^${CODE_PREFIX}[0-9]+$`);

/** @internal A code that is well formed and names a known place. */
export interface KnownPlaceCode {
  readonly code: string;
  readonly level: PlaceLevel;
}

function unknownPlace(code: string): SafeParseResult<never> {
  return failWith('UNKNOWN_PLACE', `No place has the code ${code}.`);
}

/**
 * @internal Reads the text of a place code: letter case and the spaces around it are free.
 *
 * @param tables - The known places.
 * @param input - Any value.
 * @returns The code and its level, or the reason it was rejected.
 */
export function readPlaceCode(
  tables: PlaceTables,
  input: unknown,
): SafeParseResult<KnownPlaceCode> {
  if (typeof input !== 'string') return failWith('INVALID_TYPE', NOT_TEXT_MESSAGE);
  if (input.length > MAX_INPUT_LENGTH) return failWith('INVALID_FORMAT', TOO_LONG_MESSAGE);
  const code = input.trim().toUpperCase();
  const level = levelOfCodeLength(code.length);
  if (level === undefined || !CODE_SHAPE.test(code)) {
    return failWith('INVALID_FORMAT', NOT_A_CODE_MESSAGE);
  }
  return Object.hasOwn(tables[level], code)
    ? { success: true, data: { code, level } }
    : unknownPlace(code);
}
