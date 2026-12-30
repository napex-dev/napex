// Which records a flow's Create Records gives an Id: the flow's own, those another of its variables holds, or those of who handed them over (#251).
import { FAULT, ask, assign, child, item, list, needs, rec, ref, start, v } from '../ask.ts';
import { go, loopOver } from '../fixtures.ts';

const create = (name: string, inputReference: string, more: object = {}) => ({ name, inputReference, ...more });
const creates = (name: string, inputReference: string, connector?: string) => ({ recordCreates: [create(name, inputReference, connector ? { connector } : {})] });
const faulted = (inputReference: string) => ({ recordCreates: [create('A', inputReference, { faultConnector: 'Fault' })] });
const show = (name: string, value: string) => `Hq_T.say('${name} ' + Hq_T.show(${value}));`;
const counted = (object: string) => `Hq_T.say('saved ' + [SELECT COUNT() FROM ${object}]);`;

const leads = [list('vRows', 'SObject', { objectType: 'Lead' }), rec('vTwin', 'Lead')];
const threeLeads = "Lead twin = new Lead(LastName = 't', Company = 'c'); List<Lead> rows = new List<Lead>{new Lead(LastName = 'x', Company = 'one'), new Lead(LastName = 'y', Company = 'two'), new Lead(LastName = 'z', Company = 'three')};";
ask(251, 'Prove_leads', [...leads, start('A'), creates('A', 'vRows')], {
  given: `${threeLeads} Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vRows' => rows, 'vTwin' => twin}, 'vRows,vTwin'); ${show('caller', 'rows')} Hq_T.say('same list ' + (iv.getVariableValue('vRows') === rows) + ', same twin ' + (iv.getVariableValue('vTwin') === twin)); insert rows; ${counted('Lead')}`,
});
ask(251, 'Prove_tasks', [list('vRows', 'SObject', { objectType: 'Task' }), start('A'), creates('A', 'vRows')], {
  given: go("'vRows' => new List<Task>{new Task(Subject = 's1'), new Task(Subject = 's2')}", 'vRows'),
});

ask(251, 'Prove_one', [rec('vRow', 'Lead'), v('vOut', 'String'), start('A'), creates('A', 'vRow', 'S'), assign('S', [item('vRow.Title', 'later'), item('vOut', ref('vRow.Id'))], 'U'), { recordUpdates: [create('U', 'vRow')] }], {
  given: go("'vRow' => one", 'vRow,vOut', "Lead one = new Lead(LastName = 'x', Company = 'c');", `${show('caller', 'one')} for (Lead x : [SELECT Title FROM Lead]) Hq_T.say(x.Title);`),
  action: `Lead one = new Lead(LastName = 'x', Company = 'c'); Invocable.Action act = Invocable.Action.createCustomAction('flow', F); act.setInvocationParameter('vRow', one); Invocable.Action.Result res = act.invoke()[0]; Hq_T.say('success ' + res.isSuccess()); ${show('output', "res.getOutputParameters().get('vRow')")} ${show('caller', 'one')} ${counted('Lead')}`,
});

ask(251, 'Prove_other_holders', [list('vRows', 'SObject', { objectType: 'Case' }), list('vSame', 'SObject', { objectType: 'Case' }), rec('vRow', 'Case'), rec('vSpare', 'Case'), list('vNew', 'SObject', { objectType: 'Case' }), start('K'),
  assign('K', [item('vSame', ref('vRows')), item('vSpare', ref('vRow'))], 'A'), creates('A', 'vRows', 'B'), creates('B', 'vRow', 'C'), assign('C', [item('vNew', ref('vRow'), 'Add')])], {
  given: go("'vRows' => new List<Case>{new Case(Subject = 'a'), new Case(Subject = 'b')}, 'vRow' => new Case(Subject = 'o')", 'vRows,vSame,vRow,vSpare,vNew'),
});

const quiet = child(251, 'Prove_quiet_kid', [rec('vRow', 'Lead'), list('vRows', 'SObject', { objectType: 'Lead' }), start('A'), creates('A', 'vRow', 'B'), creates('B', 'vRows')]);
const passed = [{ name: 'vRow', value: ref('vRow') }, { name: 'vRows', value: ref('vRows') }];
ask(251, 'Prove_subflow_no_output', [rec('vRow', 'Lead'), list('vRows', 'SObject', { objectType: 'Lead' }), start('K'), { subflows: [{ name: 'K', flowName: quiet, inputAssignments: passed }] }], {
  given: go("'vRow' => one, 'vRows' => rows", 'vRow,vRows', `${threeLeads} Lead one = new Lead(LastName = 'o', Company = 'c');`, `${show('caller', 'one')} ${show('caller', 'rows')} ${counted('Lead')}`),
});

ask(251, 'Prove_loop_item', [list('vRows', 'SObject', { objectType: 'Lead' }), v('vOut', 'String'), start('L'), ...loopOver([creates('In', 'L', 'Say'), assign('Say', [item('vOut', ref('L.Id'), 'Add')], 'L')])], {
  one: go("'vRows' => rows", 'vRows,vOut', "List<Lead> rows = new List<Lead>{new Lead(LastName = 'x', Company = 'c')};", show('caller', 'rows')),
});

needs({
  classes: {
    Hq_KeepLead: `public class Hq_KeepLead {
  public static Lead kept;
  public class Out { @InvocableVariable public Lead record; }
  @InvocableMethod public static List<Out> give(List<String> names) {
    kept = new Lead(LastName = names[0], Company = 'c');
    Out o = new Out();
    o.record = kept;
    return new List<Out>{ o };
  }
}`,
  },
});
ask(251, 'Prove_from_action', [rec('vRow', 'Lead'), start('G'), { actionCalls: [{ name: 'G', actionType: 'apex', actionName: 'Hq_KeepLead', inputParameters: [{ name: 'names', value: 'kept' }], outputParameters: [{ name: 'record', assignToReference: 'vRow' }], connector: 'A' }] }, creates('A', 'vRow')], {
  given: go('', 'vRow', '', show('kept', 'Hq_KeepLead.kept')),
});

const failed = [v('vMsg', 'String'), start('A')];
ask(251, 'Prove_one_refused', [rec('vRow', 'Lead'), ...failed, faulted('vRow'), FAULT()], {
  given: `Lead one = new Lead(Company = 'c'); Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vRow' => one}, 'vRow,vMsg'); ${show('caller', 'one')} Hq_T.say('same ' + (iv.getVariableValue('vRow') === one)); ${counted('Lead')}`,
});
ask(251, 'Prove_all_refused', [list('vRows', 'SObject', { objectType: 'Lead' }), ...failed, faulted('vRows'), FAULT()], {
  given: `List<Lead> rows = new List<Lead>{new Lead(Company = 'c'), new Lead(Company = 'd')}; Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vRows' => rows}, 'vRows,vMsg'); ${show('caller', 'rows')} Hq_T.say('same list ' + (iv.getVariableValue('vRows') === rows)); ${counted('Lead')}`,
});
