// A value with an input mode in front of it (#192).
import { ask, cond, set, test, v } from '../ask.ts';
import { go } from '../fixtures.ts';

for (const mode of ['Custom', 'Resource', 'Formula']) for (const [n, type, value] of [['text', 'String', { stringValue: 'x' }], ['number', 'Number', { numberValue: 3 }], ['yes', 'Boolean', { booleanValue: true }], ['ref', 'String', { elementReference: 'vIn' }], ['none', 'String', {}]] as const)
  ask(192, `${mode}_${n}`, [v('vIn', 'String'), ...set(type, { inputConfiguratorMode: mode, ...value }, type === 'Number' ? { scale: 0 } : {})], { read: go("'vIn' => 'given'") });
ask(192, 'In_condition', [v('vIn', 'String'), ...test([cond('vIn', 'EqualTo', { inputConfiguratorMode: 'Custom', stringValue: 'x' })])], { same: go("'vIn' => 'x'"), other: go("'vIn' => 'y'") });
