// Flow runner: the Custom Error element, which refuses the save of the record that triggered the flow with messages of its own, on the record or on a field (cases dml/363, 364, 366, 368-371).

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import { findField, sobjectOf } from '@napex/apex-model';
import type { Build, Element, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { compileTemplateRead } from '../resources/references.ts';
import { compileTemplate } from '../resources/resources.ts';

const CODE = 'FIELD_CUSTOM_VALIDATION_EXCEPTION';

export function compileCustomError(b: Build, el: FlowElement): Element {
  const messages: { text: Read; field: string | undefined }[] = childrenNamed(el.node, 'customErrorMessages').map((m) => ({
    text: compileTemplate(b, el.name, { name: el.name, text: childText(m, 'errorMessage') ?? '', plainText: true }, compileTemplateRead),
    field: childText(m, 'isFieldError') === 'true' ? childText(m, 'fieldSelection') ?? '' : undefined,
  }));
  const next = b.link(el.node);
  return {
    name: el.name,
    run(fr) {
      const describe = fr.record && sobjectOf(fr.record)?.describe;
      if (!describe) throw flowGap(fr, el.name, 'a Custom Error in a flow that runs for no record');
      for (const { text, field } of messages) {
        const name = field === undefined ? undefined : findField(describe, field)?.name;
        if (field !== undefined && !name) throw flowGap(fr, el.name, `a Custom Error on the field ${field}, which ${describe.name} does not have`);
        fr.customErrors ??= new Map();
        fr.customErrors.set(name ?? '', { code: CODE, message: fr.host.textOf(text(fr)), fields: name ? [name] : [] });
      }
      return next();
    },
  };
}
