// Flow runner: the Custom Error element, which refuses the save of the record that triggered the flow with messages of its own, on the record or on a field (cases dml/363, 364, 366, 368-371).

import { childText, childrenNamed, type FlowElement } from '@napex/mirror';
import { findField, sobjectOf } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { flowGap } from './gap.ts';
import { compileRead, type Read } from './references.ts';
import { compileTemplate } from './resources.ts';

/** The status code of every Custom Error, on the record or on a field (case dml/368). */
const CODE = 'FIELD_CUSTOM_VALIDATION_EXCEPTION';

/**
 * The element keeps its messages on the frame and the interview goes on along its connector: what follows still runs (case dml/369).
 * An interview has one message for the record and one for each field: a later one takes the place of an earlier one (case dml/364).
 */
export function compileCustomError(b: Build, el: FlowElement): Element {
  const messages: { text: Read; field: string | undefined }[] = childrenNamed(el.node, 'customErrorMessages').map((m) => ({
    text: compileTemplate(b, el.name, { name: el.name, text: childText(m, 'errorMessage') ?? '', plainText: true }, compileRead),
    field: childText(m, 'isFieldError') === 'true' ? childText(m, 'fieldSelection') ?? '' : undefined,
  }));
  const next = b.link(el.node);
  return {
    name: el.name,
    run(fr) {
      const describe = fr.record && sobjectOf(fr.record)?.describe;
      // Started from Apex, the org ends the run with a numbered System.UnexpectedException.
      if (!describe) throw flowGap(fr, el.name, 'a Custom Error in a flow that runs for no record');
      for (const { text, field } of messages) {
        const name = field === undefined ? undefined : findField(describe, field)?.name;
        if (field !== undefined && !name) throw flowGap(fr, el.name, `a Custom Error on the field ${field}, which ${describe.name} does not have`);
        fr.customErrors ??= new Map();
        fr.customErrors.set(name ?? '', { code: CODE, message: fr.ctx.toString(text(fr)), fields: name ? [name] : [] });
      }
      return next();
    },
  };
}
