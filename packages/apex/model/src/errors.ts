import type { SourceLoc } from './gap.ts';
import { Decimal, type ApexObject, type Value } from './values.ts';

export * from './gap.ts';

export type TriggerChain = 'depth' | { code: string; message: string; fields: string[] };

export class ApexException extends Error {
  readonly type: string;
  loc?: SourceLoc | null;

  constructor(type: string, message: string, loc?: SourceLoc | null) {
    super(message);
    this.type = type;
    this.loc = loc;
    this.name = 'ApexException';
  }

  object?: ApexObject;

  uncatchable = false;

  caughtInQueryLoop?: boolean;

  data?: unknown;

  systemCode?: boolean;

  systemLine?: number;

  bareInTestResult?: boolean;

  triggerChain?: TriggerChain;

  externalEntryOnly?: boolean;

  externalEntry?: boolean;

  noApexFrame?: boolean;

  nullMessage?: boolean;
}

export function uncatchableException(type: string, message: string): ApexException {
  const err = new ApexException(type, message);
  err.uncatchable = true;
  return err;
}

export function queryUnexpected(message: string, inQueryLoop: 'caught' | 'uncaught'): ApexException {
  return Object.assign(uncatchableException('System.UnexpectedException', message), { caughtInQueryLoop: inQueryLoop === 'caught' });
}

export const systemError = (): ApexException => uncatchableException('System.UnexpectedException', 'Salesforce System Error: 0-0 (0) (0)');

export function notADecimal(double: 'NaN' | 'Infinity' = 'NaN', uncatchable = false): ApexException {
  const err = new ApexException('System.MathException', `Cannot represent Double '${double}' as a Decimal`);
  err.uncatchable = uncatchable;
  return err;
}

export function decimalOfDouble(d: number): Decimal {
  if (!Number.isFinite(d)) throw notADecimal(Number.isNaN(d) ? 'NaN' : 'Infinity');
  return Decimal.fromDouble(d);
}

function decimalHoldingNaN(): Decimal {
  const read = (): never => {
    throw notADecimal();
  };
  return Object.defineProperties(new Decimal(0n, 0), { unscaled: { get: read }, scale: { get: read }, toNumber: { value: read }, toString: { value: () => 'NaN' } });
}

export const NAN_DECIMAL = decimalHoldingNaN();

export const holdsNaN = (v: Value): boolean => v?.t === 'Decimal' && v.v === NAN_DECIMAL;

export const nullPointer = () => new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');

export const unsupportedInJson = (message: string) => (): never => {
  throw new ApexException('System.JSONException', message);
};

export const nullArgument = () => new ApexException('System.NullPointerException', 'Argument cannot be null.');

export function required<T>(v: T | null | undefined): T {
  if (v === null || v === undefined) throw nullArgument();
  return v;
}

export const nullArgumentAt = (position: number) => new ApexException('System.NullPointerException', `Argument ${position} cannot be null`);
