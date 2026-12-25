// JSON characters: the classes and escapes the lexer (JSONParser) and the reader (JSON.deserialize) share.

export const isDigit = (c: string | undefined) => c !== undefined && c >= '0' && c <= '9';

export const isIdentifier = (c: string | undefined) => c !== undefined && /[A-Za-z0-9_$]/.test(c);

export const SIMPLE_ESCAPES: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
