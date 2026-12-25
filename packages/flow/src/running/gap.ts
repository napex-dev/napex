// Flow runner: gaps, the closures an unbuilt construct compiles to and the error they raise when reached (docs/explanation/design/language.md rule 6).

import { NotImplementedError, type GapKind } from '@napex/apex-model';
import type { Element, Frame } from './compiled.ts';

export function flowGap(fr: Frame, element: string, feature: string, kind?: GapKind): NotImplementedError {
  return new NotImplementedError(`flow ${fr.flow.def.name}.${element}: ${feature}`, fr.host.loc, kind);
}

export function gapElement(name: string, feature: string): Element {
  return {
    name,
    run(fr) {
      throw flowGap(fr, name, feature);
    },
  };
}
