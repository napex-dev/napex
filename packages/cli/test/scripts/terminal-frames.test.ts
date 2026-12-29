import { expect, it } from 'vitest';
import { terminal } from '../../../../scripts/terminal-frames.ts';

const after = (output: string, rows = 3, columns = 10): string[] => {
  const shell = terminal(rows, columns);
  shell.write(output);
  return shell.screen().map((line) => line.map((cell) => cell.character).join(''));
};

it.each([
  ['text on its rows', 'one\r\ntwo', ['one', 'two', '']],
  ['the last rows once it scrolls', 'a\r\nb\r\nc\r\nd', ['b', 'c', 'd']],
  ['a row drawn again', 'old one\r\nlast\x1b[1A\x1b[2K\x1b[Gnew', ['new', 'last', '']],
  ['long text on the next row', 'abcdefghijkl', ['abcdefghij', 'kl', '']],
])('shows %s', (_, output, rows) => {
  expect(after(output)).toEqual(rows);
});

it('keeps the look of each character', () => {
  const shell = terminal(1, 10);
  shell.write('\x1b[31m\x1b[1mx\x1b[22m\x1b[39my');
  expect(shell.screen()[0]).toEqual([{ character: 'x', colour: 'bad', strong: true }, { character: 'y', colour: undefined, strong: false, mute: false }]);
});

it.each([['sequence', '\x1b[5;5H'], ['control character', '^D\b\b']])('stops at a %s it does not know', (_, output) => {
  expect(() => after(output)).toThrow('not drawn yet');
});
