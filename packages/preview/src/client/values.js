// A property's text in the URL as the value the component gets.

/** What reads as something other than text when the source does not say the property's type: true, false, null, a number, JSON. */
const LITERAL = /^\s*(true|false|null|-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?|[[{"].*)\s*$/s;

export function valueOf(text, type) {
  if (type === 'boolean') return text === 'true';
  if (type === 'number') return text === '' ? undefined : Number(text);
  if (type === 'json' || (type === 'unknown' && LITERAL.test(text))) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}
