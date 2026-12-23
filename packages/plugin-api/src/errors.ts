import type { ApexObject } from './values.ts';

export interface SourceLoc {
  file: string;
  line: number;
  col: number;
}

/**
 * How a DmlException relates to a failed chain of triggers (case triggers/023). `depth` is the save the trigger depth refused: the trigger that made it
 * wraps it as any failure. A refusal is the wrapped one: every trigger frame above reports it unchanged, and the outermost save fails with it.
 */
export type TriggerChain = 'depth' | { code: string; message: string; fields: string[] };

/** An Apex exception, e.g. System.MathException: Divide by 0. Catchable by Apex code. */
export class ApexException extends Error {
  /** Fully qualified type, e.g. "System.MathException". */
  readonly type: string;
  /**
   * Where it was thrown; the runtime fills in the current statement when
   * omitted. `null` means the org reports no line, as for exceptions raised
   * in platform code ("External entry point").
   */
  loc?: SourceLoc | null;

  constructor(type: string, message: string, loc?: SourceLoc | null) {
    super(message);
    this.type = type;
    this.loc = loc;
    this.name = 'ApexException';
  }

  /**
   * The Apex exception object. Set by `throw` in Apex code; for exceptions
   * raised by native code the runtime creates it when a catch clause needs it
   * (docs/explanation/design/language.md). Native code never sets it.
   */
  object?: ApexObject;

  /**
   * True for an exception no catch clause can catch and that skips finally
   * blocks. The org does this for LimitException and AssertException (by
   * type), and for the FinalExceptions of changing a read-only record or
   * collection (cases metadata/007, 009-013, collections/009, 031,
   * sobjects/051), not for every FinalException.
   */
  uncatchable = false;

  /**
   * State for the exception class's `raised` hook beyond the message, such as
   * a DmlException's failed rows. Native code sets it when it raises.
   */
  data?: unknown;

  /**
   * Raised inside platform code: the org's stack trace starts with a
   * "(System Code)" frame above the Apex frames (Test.startTest twice, case
   * tests/Tst_Future). Native code sets it when it raises.
   */
  systemCode?: boolean;

  /** A test result reports the bare message, with no type and no stack ("Methods defined as TestMethod do not support Web service callouts", case tests/Tst_WebServiceMock). */
  bareInTestResult?: boolean;

  /** Set on the DmlException of a save that a chain of nested triggers failed: the trigger frames above it pass it on unwrapped (case triggers/023). */
  triggerChain?: TriggerChain;

  /** A test result reports "External entry point" and no Apex frame: raised by the platform before the Apex constructor body ran (ApexPages.Message(null, ...), case tests/Tst_ApexPagesMessageDetail). */
  externalEntryOnly?: boolean;

  /** Report "External entry point" above the Apex frames in test results (Assert.fail, tests/Tst_UserDefaults). */
  externalEntry?: boolean;
}

/**
 * A feature the runtime does not support yet. Never catchable by Apex code:
 * it always stops the run, so a gap can never pass as a wrong answer.
 */
export class NotImplementedError extends Error {
  readonly feature: string;
  loc?: SourceLoc;

  constructor(feature: string, loc?: SourceLoc) {
    super(`not implemented: ${feature}${loc ? ` (${loc.file}:${loc.line}:${loc.col})` : ''}`);
    this.feature = feature;
    this.loc = loc;
    this.name = 'NotImplementedError';
  }
}

export const nullPointer = () => new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');

/** What a native method throws for a null argument it does not accept. */
export const nullArgument = () => new ApexException('System.NullPointerException', 'Argument cannot be null.');

/** The same for a method that names the position of the argument (1-based). */
export const nullArgumentAt = (position: number) => new ApexException('System.NullPointerException', `Argument ${position} cannot be null`);
