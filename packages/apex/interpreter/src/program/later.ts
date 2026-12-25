// Units a run is not loaded with, asked for when it first needs one (docs/explanation/design/project.md).

export interface LaterUnit {
  readonly kind: 'class' | 'trigger';
  readonly source: string;
  readonly file: string;
  readonly namespace?: string | null;
  readonly apiVersion?: number | null;
}

export interface LaterUnits {
  classNamed(name: string): readonly LaterUnit[];
  triggersOn(sobject: string): readonly LaterUnit[];
}

export interface Later {
  classNamed(name: string): void;
  triggersOn(sobject: string): void;
}

export class UnitProblem extends Error {
  readonly problem: { message: string; file: string; line: number };

  constructor(text: string, problem: { message: string; file: string; line: number }) {
    super(text);
    this.problem = problem;
  }
}
