// What a user holds on a record, each level including the ones below it.
export type Level = 0 | 1 | 2 | 3;
export const NONE: Level = 0;
export const READ: Level = 1;
export const EDIT: Level = 2;
export const ALL: Level = 3;
