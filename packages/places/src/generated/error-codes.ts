// GENERATED: edit spec/ instead. Run `just codegen` to refresh.

/** Version of the shared spec this code was generated from. */
export const SPEC_VERSION = '0.1.0';

/**
 * Error code shared by every malagasy-address language port.
 *
 * - `INVALID_TYPE`: The input is not of the accepted type (for example a string or a non-integer where an integer is expected).
 * - `INVALID_FORMAT`: The input text cannot be read as a value of this module (wrong characters or wrong length).
 * - `UNKNOWN_PLACE`: The code or name is well formed but matches no region, district, commune or fokontany in the list of divisions.
 * - `OUT_OF_RANGE`: A latitude or longitude is outside its range, or the point is outside Madagascar.
 */
export type ErrorCode = 'INVALID_TYPE' | 'INVALID_FORMAT' | 'UNKNOWN_PLACE' | 'OUT_OF_RANGE';

/** Languages of the messages meant for end users. */
export type MessageLocale = 'en' | 'fr';

const USER_MESSAGES: Readonly<Record<ErrorCode, Readonly<Record<MessageLocale, string>>>> = {
  INVALID_TYPE: {
    en: 'This value has the wrong type.',
    fr: "Cette valeur n'a pas le bon type.",
  },
  INVALID_FORMAT: {
    en: 'This value is not written in a format we can read.',
    fr: "Cette valeur n'est pas écrite dans un format lisible.",
  },
  UNKNOWN_PLACE: {
    en: 'This place is not in the list of Madagascar divisions.',
    fr: 'Ce lieu ne figure pas dans la liste des divisions de Madagascar.',
  },
  OUT_OF_RANGE: {
    en: 'This value is outside the allowed range.',
    fr: 'Cette valeur est hors des limites autorisées.',
  },
};

/**
 * A message for the end user of a form, in their language, for an error code or an error.
 *
 * @param error - A {@link MalagasyAddressError} or its {@link ErrorCode}.
 * @param locale - `en` (default) or `fr`.
 * @returns A short sentence that fits next to a field.
 *
 * @example
 * ```ts
 * describeError('INVALID_FORMAT', 'fr'); // "Cette valeur n'est pas écrite dans un format lisible."
 * ```
 */
export function describeError(
  error: ErrorCode | { readonly code: ErrorCode },
  locale: MessageLocale = 'en',
): string {
  const code = typeof error === 'string' ? error : error.code;
  return USER_MESSAGES[code][locale];
}

/**
 * Outcome of a `safeParse…` function: the value, or the error that would have been thrown.
 *
 * @example
 * ```ts
 * const result = safeParsePhone(input);
 * if (result.success) console.log(result.data);
 * else console.log(result.error.code);
 * ```
 */
export type SafeParseResult<T> =
  | { readonly success: true; readonly data: T }
  | { readonly success: false; readonly error: MalagasyAddressError };

/**
 * Error thrown by malagasy-address functions. Check `code`, which is the same in every language.
 *
 * @example
 * ```ts
 * try {
 *   spell(-1);
 * } catch (error) {
 *   if (error instanceof MalagasyAddressError && error.code === 'OUT_OF_RANGE') {
 *     // handle it
 *   }
 * }
 * ```
 */
export class MalagasyAddressError extends Error {
  /** Always `'MalagasyAddressError'`. */
  override readonly name = 'MalagasyAddressError';
  /** Why the call failed; the same code in every language. */
  readonly code: ErrorCode;

  /**
   * Creates an error with a shared spec code.
   *
   * @param code - Shared spec error code.
   * @param message - Human-readable explanation, in English.
   */
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }

  /**
   * Makes `instanceof MalagasyAddressError` true for errors from any malagasy-address package or build.
   *
   * @remarks Each package, and its ESM and CommonJS builds, has its own copy of this class,
   * so the check looks at the error's shape instead of its prototype chain.
   *
   * @param value - Any value, usually a caught error.
   * @returns `true` when `value` is an malagasy-address error.
   */
  static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === 'MalagasyAddressError' && 'code' in value;
  }
}

/**
 * @internal A rejected parse carrying its shared error code.
 *
 * @param code - The shared error code.
 * @param message - What was wrong with the input.
 * @returns `{ success: false, error }`.
 */
export function failWith(code: ErrorCode, message: string): SafeParseResult<never> {
  return { success: false, error: new MalagasyAddressError(code, message) };
}

/**
 * @internal Runs a writing function and returns its value, or the malagasy-address error it threw.
 * Other errors are bugs and are thrown again.
 *
 * @param run - The call to make.
 * @returns The value, or the error.
 */
export function safeCall<T>(run: () => T): SafeParseResult<T> {
  try {
    return { success: true, data: run() };
  } catch (error) {
    if (error instanceof MalagasyAddressError) return { success: false, error };
    throw error;
  }
}

/**
 * @internal Runs a writing function and returns its value, or `undefined` when it failed.
 *
 * @param run - The call to make.
 * @returns The value, or `undefined`.
 */
export function tryCall<T>(run: () => T): T | undefined {
  const result = safeCall(run);
  return result.success ? result.data : undefined;
}
