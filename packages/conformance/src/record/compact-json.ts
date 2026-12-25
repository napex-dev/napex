// The text of a large recording: an object or list that fits a line, such as the info of one field, takes one line, and only a longer one is spread out.

const WIDTH = 1300;

export function compactJson(value: unknown, indent = '', room = WIDTH): string {
  const line = JSON.stringify(value);
  if (line.length <= room - indent.length || typeof value !== 'object' || value === null) return line;
  const inner = `${indent}  `;
  if (Array.isArray(value)) return `[\n${value.map((item) => inner + compactJson(item, inner)).join(',\n')}\n${indent}]`;
  const entries = Object.entries(value).filter(([, item]) => item !== undefined);
  const lines = entries.map(([key, item]) => {
    const head = `${inner}${JSON.stringify(key)}: `;
    return head + compactJson(item, inner, WIDTH - head.length + inner.length);
  });
  return `{\n${lines.join(',\n')}\n${indent}}`;
}
