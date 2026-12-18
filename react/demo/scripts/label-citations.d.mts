/**
 * Types for `label-citations.mjs`, which is plain ESM JavaScript shared by the
 * audit script (`npm run audit`) and `kit-docs/shared/playground/labelHygiene.test.ts`.
 * One detector, one definition of what a citation looks like: the audit counts
 * them, the test fails on them.
 */

/** True when a printed string wears a source citation — `(…:44,:139)` and
 *  friends — as opposed to an ordinary parenthetical like `(100%)`. */
export declare function hasCitation(text: string): boolean;

/** The same string with every citation group dropped and the leftovers tidied. */
export declare function stripCitations(text: string): string;
