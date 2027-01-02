export interface SourceLoc {
  file: string;
  line: number;
  col: number;
}

export type GapKind = 'platform' | 'project-data';

export const lackingIn = (name: string | undefined): GapKind => (name?.includes('__') ? 'project-data' : 'platform');

export const LEAVABLE_TYPES = ['Flow', 'AssignmentRule', 'AutoResponseRule', 'EscalationRule', 'EntitlementProcess'] as const;

export type Leavable = `${(typeof LEAVABLE_TYPES)[number]}:${string}`;

export class NotImplementedError extends Error {
  readonly feature: string;
  readonly kind: GapKind;
  loc?: SourceLoc;
  canLeaveOut?: Leavable;
  inQueryLoop?: Error;

  constructor(feature: string, loc?: SourceLoc, kind: GapKind = 'platform') {
    super(`not implemented: ${feature}${loc ? ` (${loc.file}:${loc.line}:${loc.col})` : ''}`);
    this.feature = feature;
    this.kind = kind;
    this.loc = loc;
    this.name = 'NotImplementedError';
  }
}

export class NotSerializableError extends NotImplementedError {
  readonly typeName: string;

  constructor(typeName: string, loc?: SourceLoc) {
    super(`a copy of a ${typeName} for an async job`, loc);
    this.typeName = typeName;
  }
}
