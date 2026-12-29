// What a scratch org's answer to a case is stored as, beside the case (docs/explanation/design/principles.md).

import type { DebugLine, TestMethodResult } from '@napex/apex-interpreter';

export interface Recording {
  apiVersion: string;
  compiled: boolean;
  compileProblem: string | null;
  debug: DebugLine[];
  exception: { type: string; message: string; line: number | null } | null;
}

export interface UnitCoverage {
  name: string;
  kind: 'class' | 'trigger';
  covered: number[];
  uncovered: number[];
}

export interface CoverageRecording {
  apiVersion: string;
  units: UnitCoverage[];
}

export interface TestRecording {
  apiVersion: string;
  compiled: boolean;
  compileProblem: string | null;
  methods: TestMethodResult[];
  coverage?: CoverageRecording;
}

export interface CompileProblem {
  message: string;
  line: number | null;
}

export interface CompileRecording {
  apiVersion: string;
  classes: { name: string; problem: CompileProblem | null; others?: CompileProblem[] }[];
}
