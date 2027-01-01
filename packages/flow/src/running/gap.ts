// Flow runner: gaps, the closures an unbuilt construct compiles to and the error they raise when reached (docs/explanation/design/language.md rule 6).

import { NotImplementedError, type Feature, type GapKind } from '@napex/apex-model';
import type { Build, Element, Frame } from './compiled.ts';

export function flowGap(fr: Frame, element: string, feature: string, kind?: GapKind): NotImplementedError {
  return new NotImplementedError(`flow ${fr.flow.def.name}.${element}: ${feature}`, fr.host.loc, kind);
}

export function gapElement(b: Build, name: string, feature: Feature): Element {
  return { name, run: b.gap(name, feature) };
}
