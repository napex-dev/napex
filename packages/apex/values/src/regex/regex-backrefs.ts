// Whether a backreference of a translated pattern can reach a group that captured nothing: Java then fails to match and JS matches empty.

interface Group {
  name: string | undefined;
  parent: Group | undefined;
  branch: number;
  branches: number;
  optional: boolean;
  negated: boolean;
  closed: boolean;
}

interface Reference {
  name: string;
  path: Step[];
}

interface Step {
  group: Group;
  branch: number;
}

const OPENER = /^\((?:\?(?:<([A-Za-z_][A-Za-z0-9_]*)>|<[=!]|[=!]|[-a-z]*:))?/;
const OPTIONAL = /^(?:[*?]|\{0[,}])/;

export function mayReferUnset(source: string): boolean {
  const root = newGroup(undefined, undefined, 0, false);
  const named = new Map<string, Group>();
  const references: Reference[] = [];
  let open = root;
  let unclosed = false;
  let classDepth = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (c === '\\') {
      const reference = classDepth === 0 ? /^\\k<(\w+)>/.exec(source.slice(i)) : null;
      if (reference) {
        unclosed ||= !named.get(reference[1]!)?.closed;
        references.push({ name: reference[1]!, path: pathOf(open) });
        i += reference[0].length - 1;
      } else i++;
    } else if (c === '[') classDepth++;
    else if (c === ']') classDepth--;
    else if (classDepth > 0) continue;
    else if (c === '(') {
      const opener = OPENER.exec(source.slice(i))!;
      open = newGroup(open, opener[1], open.branches - 1, opener[0].endsWith('!'));
      if (opener[1]) named.set(opener[1], open);
      i += opener[0].length - 1;
    } else if (c === ')') {
      open.closed = true;
      open.optional = OPTIONAL.test(source.slice(i + 1));
      open = open.parent!;
    } else if (c === '|') open.branches++;
  }
  return unclosed || references.some((r) => mayBeUnset(named.get(r.name)!, r.path));
}

const newGroup = (parent: Group | undefined, name: string | undefined, branch: number, negated: boolean): Group => ({ name, parent, branch, branches: 1, optional: false, negated, closed: false });

function pathOf(innermost: Group): Step[] {
  const path: Step[] = [{ group: innermost, branch: innermost.branches - 1 }];
  for (let g = innermost; g.parent; g = g.parent) path.push({ group: g.parent, branch: g.branch });
  return path;
}

function mayBeUnset(target: Group, reference: Step[]): boolean {
  for (let g: Group = target; g.parent; g = g.parent) {
    const shared = reference.some((step) => step.group === g);
    if (!shared && (g.optional || g.negated)) return true;
    const outer = g.parent;
    if (outer.branches > 1 && !reference.some((step) => step.group === outer && step.branch === g.branch)) return true;
  }
  return false;
}
