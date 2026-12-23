// Invocable.Action of the type apex: a custom action over an @InvocableMethod (Act_Typed, Act_Prim, Act_Fail): its results, output parameters and errors.
List<String> out = new List<String>();
Act_Typed.calls = 0;
Invocable.Action typed = Invocable.Action.createCustomAction('apex', 'Act_Typed');
typed.setInvocationParameter('name', 'ab');
typed.setInvocationParameter('times', 3);
List<Invocable.Action.Result> res = typed.invoke();
out.add('typed results ' + res.size() + ' success ' + res[0].isSuccess() + ' calls ' + Act_Typed.calls);
out.add('typed outputs ' + res[0].getOutputParameters());
out.add('typed errors ' + res[0].getErrors());
typed.addInvocation().setInvocationParameter('name', 'cd');
typed.setInvocationParameter('loud', true);
res = typed.invoke();
out.add('two invocations ' + res.size() + ' calls ' + Act_Typed.calls);
out.add('first ' + res[0].getOutputParameters());
out.add('second ' + res[1].getOutputParameters());
typed.clearInvocations();
out.add('cleared ' + typed.invoke().size());
typed.setInvocations(new List<Map<String, Object>>{ new Map<String, Object>{ 'name' => 'ef' }, new Map<String, Object>{ 'name' => 'gh', 'times' => 2 } });
res = typed.invoke();
out.add('set invocations ' + res.size() + ' ' + res[0].getOutputParameters().get('text') + ' ' + res[1].getOutputParameters().get('text') + ' ' + res[1].getOutputParameters().get('total'));
Invocable.Action required = Invocable.Action.createCustomAction('apex', 'Act_Typed');
required.setInvocationParameter('times', 1);
try {
    Invocable.Action.Result r = required.invoke()[0];
    out.add('required missing success ' + r.isSuccess());
    for (Invocable.Action.Error e : r.getErrors()) out.add('required missing error ' + e.getCode() + ' | ' + e.getMessage());
} catch (Exception e) { out.add('required missing ' + e.getTypeName() + ' ' + e.getMessage()); }
Invocable.Action unknownParam = Invocable.Action.createCustomAction('apex', 'Act_Typed');
unknownParam.setInvocationParameter('name', 'x');
unknownParam.setInvocationParameter('nope', 1);
try {
    Invocable.Action.Result r = unknownParam.invoke()[0];
    out.add('unknown param success ' + r.isSuccess());
    for (Invocable.Action.Error e : r.getErrors()) out.add('unknown param error ' + e.getCode() + ' | ' + e.getMessage());
} catch (Exception e) { out.add('unknown param ' + e.getTypeName() + ' ' + e.getMessage()); }
Invocable.Action prim = Invocable.Action.createCustomAction('apex', 'Act_Prim');
prim.setInvocationParameter('names', 'bob');
try {
    Invocable.Action.Result r = prim.invoke()[0];
    out.add('prim success ' + r.isSuccess() + ' outputs ' + r.getOutputParameters());
    for (Invocable.Action.Error e : r.getErrors()) out.add('prim error ' + e.getCode() + ' | ' + e.getMessage());
} catch (Exception e) { out.add('prim ' + e.getTypeName() + ' ' + e.getMessage()); }
Invocable.Action fail = Invocable.Action.createCustomAction('apex', 'Act_Fail');
fail.setInvocationParameter('names', 'bob');
try {
    Invocable.Action.Result r = fail.invoke()[0];
    out.add('fail success ' + r.isSuccess() + ' outputs ' + r.getOutputParameters());
    for (Invocable.Action.Error e : r.getErrors()) out.add('fail error ' + e.getCode() + ' | ' + e.getMessage());
} catch (Exception e) { out.add('fail ' + e.getTypeName() + ' ' + e.getMessage()); }
Invocable.Action bogus = Invocable.Action.createCustomAction('apex', 'Act_No_Such_Class');
try {
    List<Invocable.Action.Result> rs = bogus.invoke();
    out.add('bogus ' + rs.size() + ' ' + (rs.isEmpty() ? '' : String.valueOf(rs[0].isSuccess())));
    for (Invocable.Action.Result r : rs) for (Invocable.Action.Error e : r.getErrors()) out.add('bogus error ' + e.getCode() + ' | ' + e.getMessage());
} catch (Exception e) { out.add('bogus ' + e.getTypeName() + ' ' + e.getMessage()); }
try {
    Invocable.Action.createCustomAction('nope', 'Act_Typed').invoke();
    out.add('bad type ok');
} catch (Exception e) { out.add('bad type ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
