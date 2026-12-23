// What a component's preview states are checked against: what it imports, so that a mock of anything else is told as the typo it probably is.

import { readFileSync } from 'node:fs';
import { codeFrame, type CompileProblem } from './compile.ts';
import { readStates, type States } from './states.ts';

/** A warning for each mocked name the component and its children do not import, and no built-in component of theirs calls. */
export function unimported(component: string, states: States, imported: readonly string[], builtIn: Iterable<string>): string[] {
  const known = new Set([...imported, ...builtIn].map((name) => name.toLowerCase()));
  return Object.entries(states.states).flatMap(([state, held]) =>
    Object.keys(held.mocks ?? {})
      .filter((name) => !known.has(name.toLowerCase()))
      .map((name) => `${states.file}:${states.line('states', state, 'mocks', name)} ${component} does not import ${name}; it imports ${imported.length ? imported.join(', ') : 'nothing that can be mocked'}`),
  );
}

/** Why a component's state file cannot be used, with the lines it points at. */
export function statesProblem(base: string, component: string): CompileProblem | undefined {
  const { problem } = readStates(base, component);
  if (!problem) return undefined;
  try {
    return { ...problem, code: codeFrame(readFileSync(problem.file, 'utf8'), problem.line) };
  } catch {
    return problem;
  }
}
