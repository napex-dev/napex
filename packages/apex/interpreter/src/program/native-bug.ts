const JS_ERRORS: ReadonlySet<unknown> = new Set([Error, TypeError, RangeError, ReferenceError, SyntaxError, URIError]);

export class NativeBug extends Error {
  readonly jsStack: string;

  constructor(method: string, cause: Error) {
    super(`Napex bug: ${method} threw ${cause.name}: ${cause.message.split('\n')[0]}. Please report it: https://github.com/napex-dev/napex/issues`, { cause });
    this.jsStack = cause.stack ?? String(cause);
  }
}

type Native = (a: unknown, b: unknown, c: unknown) => unknown;

export function guarded<F>(method: string, fn: F): F {
  const native = fn as Native;
  const caught: Native = (a, b, c) => {
    try {
      return native(a, b, c);
    } catch (err) {
      if (!(err instanceof Error) || !JS_ERRORS.has(err.constructor) || /call stack/i.test(err.message)) throw err;
      throw new NativeBug(method, err);
    }
  };
  return caught as F;
}
