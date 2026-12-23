Savepoint sbSp = Database.setSavepoint();
Account a = new Account(Name = 'Sb Get Formula Acc');
insert a;
List<String> out = new List<String>();
for (String n : new List<String>{ 'Sb Get Formula Acc', 'Sb Get Formula Missing' }) {
    Flow.Interview i = Flow.Interview.createInterview('Sb_Get_Formula', new Map<String, Object>{ 'vName' => n });
    i.start();
    Object id = i.getVariableValue('vId');
    out.add(n + ' id is the record ' + (id == a.Id) + ' null ' + (id == null) + ' label ' + i.getVariableValue('vLabel'));
}
for (String s : out) System.debug(s);
Database.rollback(sbSp);
