const COMBINING_MARKS = /\p{M}/gu;
const PUNCTUATION_AND_SPACES = /[-'’./()\s]+/gu;
export const WORD_SEPARATOR = ' ';

/**
 * @internal Writes a name so that searching ignores case, accents and punctuation.
 *
 * @param name - A place name or a search text.
 * @returns The name in lower case without accents, with punctuation read as one space.
 */
export function foldName(name: string): string {
  return name
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(PUNCTUATION_AND_SPACES, WORD_SEPARATOR)
    .trim();
}
