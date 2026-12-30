// Flow runner: the Contains filter on a multi-select picklist, met and unmet, as conditions of a query (cases dml/1195, 1212, 1213).

import type { FieldDescribe, QueryCondition } from '@napex/apex-model';
import { likeText, type Certainty, type Compared } from './compared.ts';

const all = (...items: QueryCondition[]): QueryCondition => ({ kind: 'and', items });
const any = (...items: QueryCondition[]): QueryCondition => ({ kind: 'or', items });
const not = (item: QueryCondition): QueryCondition => ({ kind: 'not', item });

export function containsInMultiSelect(field: FieldDescribe, text: string, items: readonly string[]): Compared {
  const path = [field.name];
  const selects = (item: string) => any(likeText(field, '', item, ''), likeText(field, '', item, ';%'), likeText(field, '%;', item, ''), likeText(field, '%;', item, ';%'));
  const nothing: QueryCondition = { kind: 'compare', path, op: 'in', value: [] };
  const filled: QueryCondition = { kind: 'compare', path, op: '!=', value: null };
  if (!text) return { met: () => nothing, unmet: () => nothing };

  const listed = new Set((field.picklist ?? []).filter((p) => p.active).map((p) => p.value.toLowerCase()));
  const defined = items.filter((item) => listed.has(item.toLowerCase()));
  const holdsText = likeText(field, '%', text, '%');
  const selectsAll = items.length ? all(...items.map(selects)) : nothing;
  const selectsKnown = defined.length ? all(...defined.map(selects)) : items.length ? any(...items.map(selects)) : nothing;
  const outside = (selected: QueryCondition) => all(filled, not(holdsText), not(selected));
  const blankMayMeet = items.length > 0 && !defined.length;

  return {
    met: (certainty: Certainty) => all(holdsText, certainty === 'surely' ? selectsAll : selectsKnown),
    unmet: (certainty: Certainty) => {
      if (certainty === 'surely') return outside(selectsKnown);
      return blankMayMeet ? any(outside(selectsAll), not(filled)) : outside(selectsAll);
    },
    ...(defined.length < items.length && { doubt: 'for a value the picklist does not define, where the answer depends on whether a record ever held it' }),
  };
}
