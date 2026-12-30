// Flow runner: a record filter as the query condition it is met by and the one its NOT is met by. Where Napex cannot know the answer for every row, `possibly` is wider than `surely`.

import { string, type FieldDescribe, type QueryCondition } from '@napex/apex-model';

export type Certainty = 'surely' | 'possibly';

export interface Compared {
  met(certainty: Certainty): QueryCondition;
  unmet(certainty: Certainty): QueryCondition;
  doubt?: string;
}

export const negatable = (met: QueryCondition): Compared => ({ met: () => met, unmet: () => ({ kind: 'not', item: met }) });

export const likeText = (field: FieldDescribe, before: string, text: string, after: string): QueryCondition => ({ kind: 'compare', path: [field.name], op: 'like', value: string(before + text.replace(/[\\%_]/g, '\\$&') + after) });
