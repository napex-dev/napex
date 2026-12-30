// The part of a query an org shows in an error, cut at a space or comma some 31 characters around the place that is wrong, with a caret below it (cases soql/319-336, dml/1211).

export const SHOWN_AROUND = 31;
const SEPARATOR = /[\s,]/;

export const located = (shown: string, at: number, column: number, message: string) => `\n${shown}\n${' '.repeat(at)}^\nERROR at Row:1:Column:${column}\n${message}`;

export const windowStart = (text: string, at: number): number => {
  const head = at > SHOWN_AROUND ? text.slice(0, at - SHOWN_AROUND + 1) : '';
  return Math.max(head.lastIndexOf(' '), head.lastIndexOf(','), head.lastIndexOf('\t')) + 1;
};

export function windowEnd(text: string, at: number): number {
  const cut = text.slice(at + SHOWN_AROUND).search(SEPARATOR);
  return cut < 0 ? text.length : at + SHOWN_AROUND + cut;
}
