// What a name stands for: each kind of flow resource alone, and every pair of kinds under one name (#425).
import { ask, askSharedName, assign, child, cond, formula, item, needs, ref, start, template, v, rec, list } from '../ask.ts';
import { go, three } from '../fixtures.ts';

needs({ classes: { Hq_Said: "public class Hq_Said { public class Req { @InvocableVariable public String word; } public class Out { @InvocableVariable public String back; } @InvocableMethod public static List<Out> said(List<Req> ins) { List<Out> outs = new List<Out>(); for (Req i : ins) { Out o = new Out(); o.back = 'acted'; outs.add(o); } return outs; } }" } });
const kid = child(425, 'Kid', [v('out', 'String'), start('A'), assign('A', [item('out', 'sub')])]);

interface Kind {
  parts?: (name: string) => object;
  step?: (name: string, next: string, at: string) => object[];
  ownName?: boolean;
}

const byName = { object: 'Account', filterLogic: 'and', filters: [{ field: 'Name', operator: 'EqualTo', value: 'hq1' }] };
const filled = { inputAssignments: [{ field: 'Site', value: 'set' }] };
const decision = (name: string, rule: string, next: string) => ({ decisions: [{ name, defaultConnector: next, defaultConnectorLabel: 'no', rules: [{ name: rule, conditionLogic: 'and', conditions: [cond('vPad', 'IsNull', true)], connector: next }] }] });
const counted = { dataType: 'Number', isCollection: false, scale: 0, transformValues: [{ transformValueActions: [{ transformType: 'Count', inputParameters: [{ name: 'aggregationValues', value: ref('vRows') }] }] }] };

const KINDS: Record<string, Kind> = {
  Variable: { parts: (name) => v(name, 'String', { value: 'var' }) },
  Constant: { parts: (name) => ({ constants: [{ name, dataType: 'String', value: 'const' }] }) },
  Formula: { parts: (name) => formula(name, 'String', '"formula"') },
  Template: { parts: (name) => template(name, 'template') },
  Outcome: { step: (name, next, at) => [decision(`Pick${at}`, name, next)], ownName: true },
  Loop: { step: (name, next, at) => [{ loops: [{ name, collectionReference: 'vTexts', iterationOrder: 'Asc', nextValueConnector: `Turn${at}`, noMoreValuesConnector: next }] }, assign(`Turn${at}`, [item('vPad', 'turned')], name)] },
  Get: { step: (name, next) => [{ recordLookups: [{ name, ...byName, getFirstRecordOnly: true, storeOutputAutomatically: true, connector: next }] }] },
  GetInto: { step: (name, next) => [{ recordLookups: [{ name, ...byName, getFirstRecordOnly: true, outputAssignments: [{ field: 'Name', assignToReference: 'vPad' }], connector: next }] }] },
  Create: { step: (name, next) => [{ recordCreates: [{ name, object: 'Account', storeOutputAutomatically: true, inputAssignments: [{ field: 'Name', value: 'hq made' }], connector: next }] }] },
  Update: { step: (name, next) => [{ recordUpdates: [{ name, ...byName, ...filled, connector: next }] }] },
  Assignment: { step: (name, next) => [assign(name, [item('vPad', 'assigned')], next)] },
  Decision: { step: (name, next, at) => [decision(name, `Yes${at}`, next)] },
  Subflow: { step: (name, next) => [{ subflows: [{ name, flowName: kid, storeOutputAutomatically: true, connector: next }] }] },
  Action: { step: (name, next) => [{ actionCalls: [{ name, actionName: 'Hq_Said', actionType: 'apex', storeOutputAutomatically: true, inputParameters: [{ name: 'word', value: 'w' }], connector: next }] }] },
  Sort: { step: (name, next) => [{ collectionProcessors: [{ name, collectionProcessorType: 'SortCollectionProcessor', elementSubtype: 'SortCollectionProcessor', collectionReference: 'vRows', sortOptions: [{ sortField: 'Name', sortOrder: 'Asc', doesPutEmptyStringAndNullFirst: false }], connector: next }] }] },
  Transform: { step: (name, next) => [{ transforms: [{ name, storeOutputAutomatically: true, ...counted, connector: next }] }] },
};

const held = [list('vTexts', 'String'), rec('vRows', 'Account', { isCollection: true }), v('vPad', 'String'), v('vOut', 'String')];
const run = { run: go("'vTexts' => new List<String>{'a'}, 'vRows' => new List<Account>{new Account(Name = 'r')}", 'vOut', three) };

function flowOf(used: readonly (readonly [Kind, string])[], end: readonly object[], endName = 'End'): object[] {
  let next = endName;
  const parts: object[] = [];
  for (const [i, [kind, name]] of [...used.entries()].reverse()) {
    if (kind.parts) parts.unshift(kind.parts(name));
    if (!kind.step) continue;
    parts.unshift(...kind.step(name, next, String(i)));
    next = kind.ownName ? `Pick${i}` : name;
  }
  return [...held, start(next), ...parts, ...end];
}

const end = (value: unknown) => assign('End', [item('vOut', value)]);
const USES: Record<string, (name: string) => object[]> = {
  declared: () => [end('done')],
  value: (name) => [end(ref(name))],
  field: (name) => [end(ref(`${name}.Name`))],
  template: (name) => [template('T', `[{!${name}}]`), end(ref('T'))],
  formula: (name) => [formula('F', 'String', `{!${name}}`), end(ref('F'))],
  isNull: (name) => [
    { decisions: [{ name: 'End', defaultConnector: 'No', defaultConnectorLabel: 'no', rules: [{ name: 'Null', conditionLogic: 'and', conditions: [cond(name, 'IsNull', true)], connector: 'Yes' }] }] },
    assign('Yes', [item('vOut', 'null')]),
    assign('No', [item('vOut', 'not null')]),
  ],
};

for (const [kindName, kind] of Object.entries(KINDS))
  for (const [useName, use] of Object.entries(USES)) ask(425, `Alone_${kindName}_${useName}`, flowOf([[kind, 'Same']], use('Same')), run);

const all = Object.entries(KINDS);
for (const [i, [one, first]] of all.entries())
  for (const [other, second] of all.slice(i)) askSharedName(425, `Pair_${one}_${other}`, flowOf([[first, 'Same'], [second, 'Same']], USES.declared!('Same')), run);
for (const [one, other] of [['Variable', 'Formula'], ['Variable', 'Constant'], ['Variable', 'Loop'], ['Variable', 'Outcome'], ['Formula', 'Get'], ['Assignment', 'Variable']])
  askSharedName(425, `Cased_${one}_${other}`, flowOf([[KINDS[one!]!, 'same'], [KINDS[other!]!, 'SAME']], USES.declared!('same')), run);

const none = { ...byName, filters: [{ field: 'Name', operator: 'EqualTo', value: 'nobody' }] };
const step = (key: string, fields: (next: string) => object): Kind => ({ step: (name, next) => [{ [key]: [{ name, ...fields(next) }] }] });
const into = { getFirstRecordOnly: true, outputAssignments: [{ field: 'Name', assignToReference: 'vPad' }] };
const found = { getFirstRecordOnly: true, storeOutputAutomatically: true };
const SECOND: Record<string, Kind> = {
  Found: KINDS.Get!,
  FoundNone: step('recordLookups', (next) => ({ ...none, ...found, connector: next })),
  FoundAll: step('recordLookups', (next) => ({ ...byName, getFirstRecordOnly: false, storeOutputAutomatically: true, connector: next })),
  Into: KINDS.GetInto!,
  IntoNone: step('recordLookups', (next) => ({ ...none, ...into, connector: next })),
  IntoRecord: { step: (name, next) => [rec('vOne', 'Account'), { recordLookups: [{ name, ...byName, getFirstRecordOnly: true, outputReference: 'vOne', queriedFields: ['Id', 'Name'], connector: next }] }] },
  Update: KINDS.Update!,
  UpdateNone: step('recordUpdates', (next) => ({ ...none, ...filled, connector: next })),
  UpdateFails: step('recordUpdates', (next) => ({ ...byName, inputAssignments: [{ field: 'OwnerId', value: 'nobody' }], connector: next, faultConnector: next })),
  Create: KINDS.Create!,
  CreateUnstored: step('recordCreates', (next) => ({ object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq made' }], connector: next })),
  Delete: step('recordDeletes', (next) => ({ ...byName, connector: next })),
  DeleteNone: step('recordDeletes', (next) => ({ ...none, connector: next })),
  ActionUnstored: step('actionCalls', (next) => ({ actionName: 'Hq_Said', actionType: 'apex', inputParameters: [{ name: 'word', value: 'w' }], connector: next })),
  SubflowUnstored: step('subflows', (next) => ({ flowName: kid, connector: next })),
  Subflow: KINDS.Subflow!,
  Action: KINDS.Action!,
  Assignment: KINDS.Assignment!,
  Outcome: KINDS.Outcome!,
};

const early = (kind: Kind, read: readonly object[], value: unknown): object[] => {
  const name = kind.ownName ? 'Pick0' : 'Same';
  const parts = flowOf([[kind, 'Same']], [...read, assign('Early', [item('vOut', value, 'Add'), item('vOut', '|', 'Add')], name), assign('End', [item('vOut', value, 'Add')])]);
  return parts.map((part) => ((part as { start?: object }).start ? start('Early') : part));
};
const flag = (use: object[]) => [v('vFlag', 'Boolean'), ...use];
const shown = { run: go("'vTexts' => new List<String>{'a'}, 'vRows' => new List<Account>{new Account(Name = 'r')}", 'vOut,vFlag', three) };
const equalTrue = [
  { decisions: [{ name: 'End', defaultConnector: 'No', defaultConnectorLabel: 'no', rules: [{ name: 'Is', conditionLogic: 'and', conditions: [cond('Same', 'EqualTo', true)], connector: 'Yes' }] }] },
  assign('Yes', [item('vOut', 'true')]),
  assign('No', [item('vOut', 'not true')]),
];
const alone = (kindName: string, kind: Kind) => {
  ask(425, `Early_${kindName}`, early(kind, [template('T', '[{!Same}]')], ref('T')), run);
  ask(425, `Late_${kindName}`, flowOf([[kind, 'Same']], USES.template!('Same')), run);
  ask(425, `Flag_${kindName}`, flowOf([[kind, 'Same']], flag([formula('F', 'Boolean', '{!Same}'), assign('End', [item('vFlag', ref('F'))])])), shown);
  ask(425, `Equal_${kindName}`, flowOf([[kind, 'Same']], equalTrue), run);
};
for (const [kindName, kind] of Object.entries(SECOND)) alone(kindName, kind);
for (const kindName of ['Subflow', 'Action']) {
  const output = kindName === 'Subflow' ? 'out' : 'back';
  ask(425, `Around_${kindName}`, flowOf([[SECOND[kindName]!, 'Same']], [template('T', '[{!Same}]'), assign('End', [item('vOut', ref('T'), 'Add'), item('vOut', ref(`Same.${output}`), 'Add'), item('vOut', ref('T'), 'Add')])]), run);
}
