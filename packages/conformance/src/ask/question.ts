// The questions of an ask: an expression whose value is shown, or statements that show their own, each written as a block of its own so that one leaves nothing for the next.

const STATEMENT = /;\s*$|^(?:for|while|do|if|try|switch)\b[\s\S]*\}\s*$|^\{[\s\S]*\}\s*$/i;
const WRITES = /\b(?:insert|update|upsert|delete|undelete|merge|Database|EventBus|Approval|enqueueJob|executeBatch|schedule\w*)\b/i;
const READS = /\b(?:SELECT|FIND)\b/i;
const MEASURES = /\bLimits\b/i;

export type Slots = Record<string, string[]>;

export const writes = (question: string): boolean => WRITES.test(question);

export const reads = (question: string): boolean => READS.test(question);

export const needsItsOwnRun = (question: string): boolean => MEASURES.test(question);

export function questionsIn(text: string): string[] {
  const blocks = /^---$/m.test(text) ? text.split(/^---$/m) : text.split('\n');
  return blocks.map((b) => b.trim()).filter((b) => b && !/^\/\/[^\n]*$/.test(b));
}

export function slotsIn(values: string[]): Slots {
  return Object.fromEntries(
    values.map((value) => {
      const [, name, list] = /^(\w+)=([\s\S]+)$/.exec(value) ?? [];
      if (!name) throw new Error(`--with takes name=value | value, not "${value}"`);
      return [name, list!.split(' | ').map((v) => v.trim())];
    }),
  );
}

export function filled(questions: string[], slots: Slots): string[] {
  const fill = (question: string): string[] => {
    const name = /\$(\w+)/.exec(question)?.[1];
    if (!name) return [question];
    if (!slots[name]) throw new Error(`$${name} has no values: give --with "${name}=first | second"`);
    return slots[name].flatMap((value) => fill(question.replace(new RegExp(`\\$${name}\\b`, 'g'), () => value)));
  };
  return [...new Set(questions.flatMap(fill))];
}

export function blockOf(question: string, n: number): string {
  const body = STATEMENT.test(question) ? question : `System.debug(${question});`;
  const block = `try { ${body} } catch (Exception thrown${n}) { System.debug(thrown${n}); }`;
  return writes(question) ? `Savepoint before${n} = Database.setSavepoint(); ${block} Database.rollback(before${n});` : block;
}
