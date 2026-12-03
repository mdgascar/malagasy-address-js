/**
 * The safe forms of this package's listing functions: `safe…` returns the value or the error,
 * `try…` returns the value or `undefined`. Neither throws.
 */
import { safeCall, tryCall, type SafeParseResult } from './generated/error-codes.ts';
import { listPlaces } from './list-places.ts';
import { searchPlaces } from './search-places.ts';

/**
 * Like {@link listPlaces}, but returns the error instead of throwing it.
 *
 * @param args - The arguments of {@link listPlaces}.
 * @returns `{ success: true, data }` or `{ success: false, error }`.
 *
 * @example
 * ```ts
 * safeListPlaces('MG11').success; // true
 * safeListPlaces('MG99').success; // false
 * ```
 */
export function safeListPlaces(
  ...args: Parameters<typeof listPlaces>
): SafeParseResult<ReturnType<typeof listPlaces>> {
  return safeCall(() => listPlaces(...args));
}

/**
 * Like {@link listPlaces}, but returns `undefined` instead of throwing.
 *
 * @param args - The arguments of {@link listPlaces}.
 * @returns The places, or `undefined`.
 *
 * @example
 * ```ts
 * tryListPlaces('MG11')?.length; // 13
 * tryListPlaces('MG99'); // undefined
 * ```
 */
export function tryListPlaces(
  ...args: Parameters<typeof listPlaces>
): ReturnType<typeof listPlaces> | undefined {
  return tryCall(() => listPlaces(...args));
}

/**
 * Like {@link searchPlaces}, but returns the error instead of throwing it.
 *
 * @param args - The arguments of {@link searchPlaces}.
 * @returns `{ success: true, data }` or `{ success: false, error }`.
 *
 * @example
 * ```ts
 * safeSearchPlaces('avaradrano').success; // true
 * safeSearchPlaces('a').success; // false
 * ```
 */
export function safeSearchPlaces(
  ...args: Parameters<typeof searchPlaces>
): SafeParseResult<ReturnType<typeof searchPlaces>> {
  return safeCall(() => searchPlaces(...args));
}

/**
 * Like {@link searchPlaces}, but returns `undefined` instead of throwing.
 *
 * @param args - The arguments of {@link searchPlaces}.
 * @returns The places, or `undefined`.
 *
 * @example
 * ```ts
 * trySearchPlaces('avaradrano')?.[0]?.code; // 'MG11102'
 * trySearchPlaces('a'); // undefined
 * ```
 */
export function trySearchPlaces(
  ...args: Parameters<typeof searchPlaces>
): ReturnType<typeof searchPlaces> | undefined {
  return tryCall(() => searchPlaces(...args));
}
