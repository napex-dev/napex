// Java regular expressions (cases regex/*): the Pattern and Matcher classes. Translation to JS is regex-translate.ts.
import {
  ApexException,
  boolean,
  definePlugin,
  integer,
  string,
  type NativeContext,
  type NativeInstanceMethod,
  type Value,
} from '@napex/plugin-api';
import { newState, resetState, search, setRegion, type MatcherState } from './regex-matcher.ts';
import { checkCase, matchesOf, regexFor, replaceMatches, type Hit } from './regex-replace.ts';
import { translate, type Translated } from './regex-translate.ts';

export { replaceMatches, translate };
export type { Translated };

const text = (v: Value | undefined): string => (v as { v: string }).v;
const method = (params: string[], returns: string, impl: NativeInstanceMethod['impl']): NativeInstanceMethod => ({ params, returns, impl });
const nonNull = (v: Value | undefined, what: string): string => {
  if (v === null || v === undefined) throw new ApexException('System.NullPointerException', what);
  return text(v);
};
const arg = (v: Value | undefined): string => nonNull(v, 'Argument cannot be null.');
const num = (v: Value | undefined): number => {
  if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  return (v as { v: number }).v;
};
const flag = (v: Value | undefined): boolean => {
  if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  return (v as { v: boolean }).v;
};

const PATTERN = 'Pattern';
const MATCHER = 'Matcher';

const stateOf = (self: Value): MatcherState => (self as { v: { native: MatcherState } }).v.native;
const patternOf = (self: Value): Translated => (self as { v: { native: Translated } }).v.native;

function hitOfState(s: MatcherState): Hit {
  if (!s.hit) throw new ApexException('System.StringException', 'No match found');
  return s.hit;
}

/** The group index for start(n), end(n) and group(n); the match must exist. */
function groupIndex(s: MatcherState, n: Value | undefined): number {
  const i = num(n);
  const hit = hitOfState(s);
  if (i < 0 || i > hit.groups.length - 1) throw new ApexException('System.StringException', `Group index out of bounds (parameter 1): No group ${i}`);
  return i;
}

export const regexPlugin = definePlugin({
  name: 'stdlib/regex',
  register(r) {
    const listOf = (ctx: NativeContext, items: string[]) => {
      const l = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
      for (const x of items) ctx.call(l, 'add', [string(x)]);
      return l;
    };
    const split = (ctx: NativeContext, t: Translated, input: string, limit: number): Value => {
      checkCase(ctx, t, input);
      if (input === '') return listOf(ctx, ['']);
      const parts: string[] = [];
      let last = 0;
      for (const hit of matchesOf(t, input)) {
        if (limit > 0 && parts.length === limit - 1) break;
        // A zero-width match at the start never makes an empty leading part, and none at the end splits.
        if (hit.end === hit.index && (hit.index === 0 || hit.index >= input.length)) continue;
        parts.push(input.slice(last, hit.index));
        last = hit.end;
      }
      parts.push(input.slice(last));
      if (limit === 0) while (parts.length > 1 && parts[parts.length - 1] === '') parts.pop();
      return listOf(ctx, parts);
    };
    const newMatcher = (ctx: NativeContext, re: Translated, input: string): Value => ctx.newObject({ name: MATCHER, args: [] }, newState(re, input));
    /** Fluent Matcher methods return a new object over the same state; `==` on it is false, as in the org. */
    const again = (ctx: NativeContext, self: Value): Value => ctx.newObject({ name: MATCHER, args: [] }, stateOf(self));
    const searching = (mode: 'find' | 'matches' | 'lookingAt') => method([], 'Boolean', (ctx, self) => boolean(search(ctx, stateOf(self), mode) !== null));
    const span = (end: boolean) => (_: NativeContext, self: Value, [n]: Value[]) => {
      const s = stateOf(self);
      const i = groupIndex(s, n);
      const at = hitOfState(s).spans[i];
      return integer(at ? at[end ? 1 : 0] : -1);
    };

    r.defineClass(PATTERN, {
      namespace: 'System',
      statics: {
        compile: [{ params: ['String'], returns: PATTERN, impl: (ctx: NativeContext, [p]: Value[]) => ctx.newObject({ name: PATTERN, args: [] }, translate(ctx, nonNull(p, 'Null regex'))) }],
        matches: [
          {
            params: ['String', 'String'],
            returns: 'Boolean',
            impl: (ctx: NativeContext, [p, s]: Value[]) => {
              const t = translate(ctx, nonNull(p, 'Null regex'));
              const input = nonNull(s, 'Script-thrown exception');
              checkCase(ctx, t, input);
              return boolean(regexFor(t, true, { whole: true }).exec(input) !== null);
            },
          },
        ],
        quote: [{ params: ['String'], returns: 'String', impl: (_: NativeContext, [s]: Value[]) => string(`\\Q${nonNull(s, 'Script-thrown exception').replace(/\\E/g, '\\E\\\\E\\Q')}\\E`) }],
      },
      instance: {
        matcher: method(['String'], MATCHER, (ctx, self, [s]) => newMatcher(ctx, patternOf(self), nonNull(s, 'Script-thrown exception'))),
        pattern: method([], 'String', (_, self) => string(patternOf(self).pattern)),
        split: [
          method(['String'], 'List<String>', (ctx, self, [s]) => split(ctx, patternOf(self), arg(s), 0)),
          method(['String', 'Integer'], 'List<String>', (ctx, self, [s, n]) => split(ctx, patternOf(self), arg(s), (n as { v: number }).v)),
        ],
        toString: method([], 'String', (_, self) => string(`Pattern:[delegate=Pattern[${patternOf(self).pattern}]]`)),
      },
    });

    r.defineClass(MATCHER, {
      namespace: 'System',
      statics: {
        quoteReplacement: [{ params: ['String'], returns: 'String', impl: (_: NativeContext, [s]: Value[]) => string(arg(s).replace(/[\\$]/g, '\\$&')) }],
      },
      instance: {
        matches: searching('matches'),
        lookingAt: searching('lookingAt'),
        find: [
          searching('find'),
          method(['Integer'], 'Boolean', (ctx, self, [n]) => {
            const s = stateOf(self);
            const start = num(n);
            if (start < 0 || start > s.input.length) throw new ApexException('System.StringException', 'Starting index out of bounds (parameter 1): Illegal start index');
            resetState(s);
            s.next = start;
            return boolean(search(ctx, s, 'find') !== null);
          }),
        ],
        reset: [
          method([], 'Matcher', (ctx, self) => {
            resetState(stateOf(self));
            return again(ctx, self);
          }),
          method(['String'], 'Matcher', (ctx, self, [x]) => {
            resetState(stateOf(self), arg(x));
            return again(ctx, self);
          }),
        ],
        group: [
          method([], 'String', (_, self) => string(hitOfState(stateOf(self)).groups[0]!)),
          method(['Integer'], 'String', (_, self, [n]) => {
            const s = stateOf(self);
            const i = groupIndex(s, n);
            const g = hitOfState(s).groups[i];
            return g === undefined ? null : string(g);
          }),
        ],
        groupCount: method([], 'Integer', (_, self) => integer(stateOf(self).re.groups)),
        start: [method([], 'Integer', (_, self) => integer(hitOfState(stateOf(self)).index)), method(['Integer'], 'Integer', span(false))],
        end: [method([], 'Integer', (_, self) => integer(hitOfState(stateOf(self)).end)), method(['Integer'], 'Integer', span(true))],
        replaceAll: method(['String'], 'String', (ctx, self, [x]) => string(replaceMatches(ctx, stateOf(self).re, stateOf(self).input, arg(x), true))),
        replaceFirst: method(['String'], 'String', (ctx, self, [x]) => string(replaceMatches(ctx, stateOf(self).re, stateOf(self).input, arg(x), false))),
        pattern: method([], 'Pattern', (ctx, self) => ctx.newObject({ name: PATTERN, args: [] }, stateOf(self).re)),
        region: method(['Integer', 'Integer'], 'Matcher', (ctx, self, [a, b]) => {
          setRegion(stateOf(self), num(a), num(b));
          return again(ctx, self);
        }),
        regionStart: method([], 'Integer', (_, self) => integer(stateOf(self).from)),
        regionEnd: method([], 'Integer', (_, self) => integer(stateOf(self).to)),
        hasAnchoringBounds: method([], 'Boolean', (_, self) => boolean(stateOf(self).anchoring)),
        hasTransparentBounds: method([], 'Boolean', (_, self) => boolean(stateOf(self).transparent)),
        useAnchoringBounds: method(['Boolean'], 'Matcher', (ctx, self, [b]) => {
          stateOf(self).anchoring = flag(b);
          return again(ctx, self);
        }),
        useTransparentBounds: method(['Boolean'], 'Matcher', (ctx, self, [b]) => {
          stateOf(self).transparent = flag(b);
          return again(ctx, self);
        }),
        usePattern: method(['Pattern'], 'Matcher', (ctx, self, [p]) => {
          if (p === null || p === undefined) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
          const s = stateOf(self);
          s.re = patternOf(p);
          s.hit = null;
          return again(ctx, self);
        }),
        hitEnd: method([], 'Boolean', (ctx, self) => boolean(stateOf(self).ends(ctx).hitEnd)),
        requireEnd: method([], 'Boolean', (ctx, self) => boolean(stateOf(self).ends(ctx).requireEnd)),
        toString: method([], 'String', (_, self) => {
          const s = stateOf(self);
          return string(`Matcher:[delegate=Matcher[pattern=${s.re.pattern} region=${s.from},${s.to} lastmatch=${s.hit?.groups[0] ?? ''}]]`);
        }),
      },
    });
  },
});
