// Flow runner: gaps, the closures an unbuilt construct compiles to and the error they raise when reached (docs/explanation/design/language.md rule 6).

import { NotImplementedError } from '@napex/plugin-api';
import type { Element, Frame } from './compiled.ts';

/** The error a flow construct Napex has not built raises: `not implemented: flow <Name>.<Element>: <feature>`. */
export function flowGap(fr: Frame, element: string, feature: string): NotImplementedError {
  return new NotImplementedError(`flow ${fr.flow.def.name}.${element}: ${feature}`, fr.ctx.loc);
}

/** An element that raises its gap when an interview reaches it, and never when it is only compiled. */
export function gapElement(name: string, feature: string): Element {
  return {
    name,
    run(fr) {
      throw flowGap(fr, name, feature);
    },
  };
}
