// When a flow trims a Picklist or Multipicklist value: as an input, a default or an assignment, and into each kind of target (#183).
import { ask, assign, child, item, rec, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const values: Record<string, string> = {
  lead: '  lead', trail: 'trail  ', inner: 'in  ner', blank: '   ', breaks: '\ttab\n', list: '  a ;  b  ', gaps: ' ; a;; ',
};
const apex = (text: string) => `'${text.replace(/\t/g, '\\t').replace(/\n/g, '\\n')}'`;

const targets: Record<string, readonly Record<string, unknown>[]> = {
  mark: [item('vOut', '['), item('vOut', ref('vSrc'), 'Add'), item('vOut', ']', 'Add')],
  str: [item('vOut', ref('vSrc'))],
  pick: [item('vPick', ref('vSrc'))],
  multi: [item('vMulti', ref('vSrc'))],
  field: [item('vRow.Title', ref('vSrc'))],
};
const read: Record<string, readonly string[]> = { mark: ['vOut', 'vSrc'], str: ['vOut'], pick: ['vPick'], multi: ['vMulti'], field: [] };

const run = (target: string, inputs: string) => {
  const shown = read[target]!.map((name) => `Hq_T.say('${name} [' + String.valueOf(iv.getVariableValue('${name}')) + ']');`).join(' ');
  const row = `'vRow' => new Contact()${inputs && `, ${inputs}`}`;
  return target === 'field' ? go(row, 'vRow') : `Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{${row}}, ''); ${shown}`;
};

const asking = (name: string, type: string, target: string, value: string | undefined, first: readonly Record<string, unknown>[], runs: Record<string, string>) =>
  ask(183, name, [v('vSrc', type, value === undefined ? {} : { value }), v('vText', 'String'), v('vOut', 'String'), v('vPick', 'Picklist'), v('vMulti', 'Multipicklist'), rec('vRow', 'Contact'), start('A'), assign('A', [...first, ...targets[target]!])], runs);

for (const type of ['Picklist', 'Multipicklist', 'String']) {
  const short = type.slice(0, 2);
  for (const target of Object.keys(targets)) {
    const each = (inputs: (value: string) => string) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, run(target, inputs(apex(value)))]));
    asking(`Trim_${short}_in_${target}`, type, target, undefined, [], each((value) => `'vSrc' => ${value}`));
    asking(`Trim_${short}_from_${target}`, type, target, undefined, [item('vSrc', ref('vText'))], each((value) => `'vText' => ${value}`));
    for (const [key, value] of Object.entries(values)) {
      asking(`Trim_${short}_lit_${key}_${target}`, type, target, undefined, [item('vSrc', value)], { run: run(target, '') });
      asking(`Trim_${short}_def_${key}_${target}`, type, target, value, [], { run: run(target, '') });
    }
  }
}

function asking183(name: string, type: string, key: string, kid: string) {
  const call = { subflows: [{ name: 'Kid', flowName: kid, storeOutputAutomatically: true, inputAssignments: [{ name: 'vIn', value: ref('vSrc') }], connector: 'A' }] };
  ask(183, name, [v('vSrc', type), v('vOut', 'String'), start('Set'), assign('Set', [item('vSrc', values[key]!)], 'Kid'), call, assign('A', [item('vOut', ref('Kid.vOut'))])], { run: go() });
}

for (const type of ['Picklist', 'Multipicklist', 'String']) {
  const short = type.slice(0, 2);
  const kid = child(183, `Trim_Kid_${short}`, [v('vIn', type), v('vOut', 'String'), start('A'), assign('A', [item('vOut', '['), item('vOut', ref('vIn'), 'Add'), item('vOut', ']', 'Add')])]);
  for (const key of ['lead', 'trail', 'blank'])
    asking183(`Trim_${short}_sub_${key}`, type, key, kid);
}

for (const type of ['Picklist', 'Multipicklist']) {
  const short = type.slice(0, 2);
  ask(183, `Trim_${short}_record`, [rec('vFrom', 'Contact'), v('vSrc', type), v('vOut', 'String'), start('A'), assign('A', [item('vSrc', ref('vFrom.Title')), item('vOut', '['), item('vOut', ref('vSrc'), 'Add'), item('vOut', ']', 'Add')])],
    { lead: go(`'vFrom' => new Contact(Title = '  lead  ')`), blank: go(`'vFrom' => new Contact(Title = '   ')`) });
}
