// Filter logic, `1 AND (2 OR 3)`: the one parser of the numbered-item logic of flows, duplicate and matching rules and workflow rules. What an item means stays with each of them.

export interface FilterOps<T> {
  item(index: number): T;
  not(a: T): T;
  and(a: T, b: T): T;
  or(a: T, b: T): T;
}

export type FilterLogic = <T>(ops: FilterOps<T>) => T;

export function parseFilterLogic(logic: string, items: number): FilterLogic | undefined {
  const tokens = logic.toUpperCase().match(/\d+|[A-Z]+|\S/g) ?? [];
  let at = 0;
  const either = (): FilterLogic | undefined => joined('OR', 'or', both);
  const both = (): FilterLogic | undefined => joined('AND', 'and', one);
  function joined(word: string, op: 'and' | 'or', part: () => FilterLogic | undefined): FilterLogic | undefined {
    let left = part();
    while (left && tokens[at] === word) {
      at++;
      const a: FilterLogic = left;
      const b = part();
      left = b && ((ops) => ops[op](a(ops), b(ops)));
    }
    return left;
  }
  function one(): FilterLogic | undefined {
    const token = tokens[at++];
    if (token === '(') {
      const inner = either();
      return tokens[at++] === ')' ? inner : undefined;
    }
    if (token === 'NOT') {
      const operand = one();
      return operand && ((ops) => ops.not(operand(ops)));
    }
    const n = Number(token);
    return Number.isInteger(n) && n >= 1 && n <= items ? (ops) => ops.item(n - 1) : undefined;
  }
  const whole = either();
  return at === tokens.length ? whole : undefined;
}
