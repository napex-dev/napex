// Invocable.Action.createCustomAction: the action type in another case (core/048 and 049 use the lower case 'apex' and 'flow').
Savepoint sbSp = Database.setSavepoint();
List<String> out = new List<String>();
for (String type : new List<String>{ 'Flow', 'FLOW' }) {
    try {
        Invocable.Action a = Invocable.Action.createCustomAction(type, 'Sb_Make_Trig');
        a.setInvocationParameter('vNote', 'type-case');
        Invocable.Action.Result r = a.invoke()[0];
        out.add(type + ' success ' + r.isSuccess() + ' errors ' + r.getErrors());
    } catch (Exception e) { out.add(type + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
}
for (String type : new List<String>{ 'Apex', 'APEX' }) {
    try {
        Invocable.Action a = Invocable.Action.createCustomAction(type, 'Act_Prim');
        a.setInvocationParameter('names', 'bob');
        Invocable.Action.Result r = a.invoke()[0];
        out.add(type + ' success ' + r.isSuccess() + ' outputs ' + r.getOutputParameters());
    } catch (Exception e) { out.add(type + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
Database.rollback(sbSp);
