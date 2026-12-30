// Numbers as text and defaults (#255).
import { ask, assign, item, rec, ref, set, start, template, v } from '../ask.ts';
import { go } from '../fixtures.ts';

for (const type of ['Number', 'Currency']) for (const scale of [undefined, 0, 2]) {
  const x = scale === undefined ? {} : { scale };
  ask(255, `${type}_${scale ?? 'none'}_text`, [v('vNum', type, x), template('T', '[{!vNum}]'), ...set('String', ref('T'))], Object.fromEntries(Object.entries({ eighth: '0.125', half: '2.5', whole: '5', big: '12345678.9', negative: '-1234.5', thousand: '1000', nothing: 'null', long_: '5L' }).map(([k, n]) => [k, go(`'vNum' => ${n}`)])));
  for (const [n, value] of [['ten', '10'], ['big', '12345678.9'], ['small', '0.0005'], ['zeros', '3.00']])
    ask(255, `${type}_${scale ?? 'none'}_default_${n}`, [v('vNum', type, { ...x, value: { numberValue: value } }), v('vCopy', type, { ...x, value: ref('vNum') }), rec('vRow', 'Sb_Flow__c'), template('T', '[{!vNum}] [{!vCopy}]'), v('vOut', 'String'), start('A'), assign('A', [item('vOut', ref('T')), item('vRow.Score__c', ref('vNum'))])], { read: go('', 'vOut,vNum,vCopy,vRow'), row: go("'vRow' => new Sb_Flow__c()", 'vOut,vNum,vCopy,vRow') });
}
