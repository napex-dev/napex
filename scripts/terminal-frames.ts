// Turns the output of a terminal session into frames: what each row of the screen showed, and when.
type Look = { colour?: string | undefined; strong?: boolean; mute?: boolean };
export type Cell = { character: string } & Look;

const PLAIN: Look = { strong: false, mute: false };
const STYLES: Record<number, Look> = { 0: { ...PLAIN, colour: undefined }, 1: { strong: true }, 2: { mute: true }, 22: PLAIN, 31: { colour: "bad" }, 32: { colour: "ok" }, 33: { colour: "gap" }, 36: { colour: "now" }, 39: { colour: undefined } };
const IGNORED = /^\[\?(?:25|2026)[hl]$/;
const TOKEN = /\x1b(\[[?\d;]*[A-Za-z]|[^[])|([^\x1b])/gsu;

export function terminal(rows: number, columns: number): { write(text: string): void; screen(): Cell[][] } {
  const lines: Cell[][] = [[]];
  let row = 0, column = 0, top = 0, style: Look = {};

  const to = (next: number) => {
    row = Math.max(top, next);
    while (lines.length <= row) lines.push([]);
    top = Math.max(top, row - rows + 1);
  };

  const styled = (code: number) => {
    const change = STYLES[code];
    if (!change) throw new Error(`the terminal style ${code} is not drawn yet`);
    style = { ...style, ...change };
  };

  const control = (sequence: string) => {
    if (IGNORED.test(sequence)) return;
    const kind = sequence.at(-1), count = Number(sequence.slice(1, -1) || (kind === "K" || kind === "J" || kind === "m" ? 0 : 1));
    if (kind === "m") styled(count);
    else if (kind === "A") to(row - count);
    else if (kind === "B") to(row + count);
    else if (kind === "G") column = count - 1;
    else if (kind === "K" && count === 2) lines[row] = [];
    else if (kind === "K" && count === 0) lines[row]!.length = Math.min(lines[row]!.length, column);
    else if (kind === "J" && count === 0) {
      lines[row]!.length = Math.min(lines[row]!.length, column);
      lines.length = row + 1;
    } else throw new Error(`the terminal sequence ${sequence} is not drawn yet`);
  };

  const put = (character: string) => {
    if (character === "\r") column = 0;
    else if (character === "\n") to(row + 1);
    else if (character < " ") throw new Error(`the control character ${character.charCodeAt(0)} is not drawn yet`);
    else {
      if (column === columns) {
        to(row + 1);
        column = 0;
      }
      const line = lines[row]!;
      while (line.length < column) line.push({ character: " " });
      line[column++] = { character, ...style };
    }
  };

  return {
    write(text) {
      for (const [, sequence, character] of text.matchAll(TOKEN)) sequence ? control(sequence) : put(character!);
    },
    screen: () => Array.from({ length: rows }, (_, i) => lines[top + i] ?? []),
  };
}
