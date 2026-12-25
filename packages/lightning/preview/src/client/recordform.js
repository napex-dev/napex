// What the load event of a record form hands a component beyond what its own wires hold.
import { withGaps } from './unrecorded.js';

export function loadDetail(detail, apiName) {
  const fields = Object.values(detail.objectInfos?.[apiName]?.fields ?? {}).filter((f) => f.dataType === 'Picklist' || f.dataType === 'MultiPicklist');
  const unheld = fields.map((f) => [f.apiName, { napexUnrecorded: `picklistValues.${f.apiName} of a record form's load event` }]);
  return { layoutUserStates: {}, ...detail, picklistValues: detail.picklistValues ?? withGaps(Object.fromEntries(unheld)) };
}
