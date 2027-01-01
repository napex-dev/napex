// The name of a missing feature, in full and in its general form, which holds no name from the project: a part put into it is hidden there unless it is marked as the platform's own.

export interface Feature {
  text: string;
  general: string;
}

const HIDDEN = '…';

export const platformName = (name: string): Feature => ({ text: name, general: name });

export function feature(strings: TemplateStringsArray, ...parts: (string | number | Feature)[]): Feature {
  const joined = (shown: (part: string | number | Feature) => string) => strings.reduce((text, next, i) => `${text}${shown(parts[i - 1]!)}${next}`);
  return {
    text: joined((part) => (typeof part === 'object' ? part.text : String(part))),
    general: joined((part) => (typeof part === 'object' ? part.general : HIDDEN)),
  };
}

export function referenceName(name: string): Feature {
  const [head = '', ...path] = name.split('.');
  return head.startsWith('$') && path.length ? feature`${platformName(head)}.${path.join('.')}` : head.startsWith('$') ? platformName(head) : feature`${name}`;
}
