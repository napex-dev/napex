// What reading source text needs before it looks for a name: comments blanked, and string literals kept or blanked too.

const PARTS = /('(?:\\.|[^'\\\n])*')|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;

export const withoutComments = (source: string): string => source.replace(PARTS, (found: string, literal?: string) => literal ?? found.replace(/[^\n]/g, ' '));

export const codeOnly = (source: string): string => source.replace(PARTS, ' ');
