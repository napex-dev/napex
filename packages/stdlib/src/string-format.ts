// The pattern language of String.format: MessageFormat quotes and {n} placeholders (case strings/012).

/**
 * Fills a String.format pattern. '' is one quote. A quote followed by `{` opens literal text that runs to the
 * next quote (or the end), so '{0}' stays {0}; any other quote is itself. `fill` gives the text for index n,
 * or undefined to keep the placeholder as written.
 */
export function fillFormatPattern(pattern: string, fill: (index: number) => string | undefined): string {
  let out = '';
  let quoted = false;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]!;
    if (c === "'") {
      if (pattern[i + 1] === "'") { out += "'"; i++; } else if (quoted) quoted = false;
      else if (pattern[i + 1] === '{') quoted = true;
      else out += c;
      continue;
    }
    const placeholder = quoted ? null : /^\{(\d+)\}/.exec(pattern.slice(i));
    if (!placeholder) { out += c; continue; }
    out += fill(Number(placeholder[1])) ?? placeholder[0];
    i += placeholder[0].length - 1;
  }
  return out;
}
