// A property of an answer that no recording gives: it is marked here, and reading it in the component is a Gap.
import type { Json } from './shapes.ts';

export const UNRECORDED = 'napexUnrecorded';

export const unrecorded = (what: string): Json => ({ [UNRECORDED]: what });
