// What a flow's writes to a record, and to a record variable copied from another, do to the record Apex passed in and to the other variable, for each way Apex starts a flow.
Integer made = 0;
String one(Object o) {
    if (o == null) return 'null';
    Account a = (Account) o;
    return String.valueOf(a.get('Site')) + '/' + a.get('NumberOfEmployees') + (a.Id == null ? '' : '/saved');
}
void run(String way, String mode, Boolean withTwin) {
    made++;
    Account row = new Account(Name = 'Sb row ' + made, Site = 'start', NumberOfEmployees = 1);
    Account twin = new Account(Name = 'Sb twin ' + made, Site = 'twin', NumberOfEmployees = 2);
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode, 'vRec' => row };
    if (withTwin) inputs.put('vTwin', twin);
    String head = way + ' ' + mode + (withTwin ? ' ' : ' no twin ');
    try {
        Object outRow;
        Object outTwin;
        if (way == 'create' || way == 'namespace' || way == 'class') {
            Flow.Interview f = way == 'create' ? Flow.Interview.createInterview('Sb_Share', inputs)
                : way == 'namespace' ? Flow.Interview.createInterview('', 'Sb_Share', inputs)
                : new Flow.Interview.Sb_Share(inputs);
            f.start();
            outRow = f.getVariableValue('vRec');
            outTwin = f.getVariableValue('vTwin');
        } else {
            Invocable.Action act = Invocable.Action.createCustomAction('flow', 'Sb_Share');
            if (way == 'parameter') {
                for (String key : inputs.keySet()) act.setInvocationParameter(key, inputs.get(key));
            } else {
                act.setInvocations(new List<Map<String, Object>>{ inputs });
            }
            Invocable.Action.Result result = act.invoke()[0];
            if (!result.isSuccess()) {
                System.debug(head + 'failed ' + result.getErrors()[0].getCode() + ' ' + result.getErrors()[0].getMessage());
                return;
            }
            outRow = result.getOutputParameters().get('vRec');
            outTwin = result.getOutputParameters().get('vTwin');
        }
        System.debug(head + 'caller record ' + one(row) + ' twin ' + one(twin) + ' in map ' + (inputs.get('vRec') === row));
        System.debug(head + 'flow record ' + one(outRow) + ' is caller ' + (outRow === row) + ' is twin ' + (outRow === twin));
        System.debug(head + 'flow twin ' + one(outTwin) + ' is caller twin ' + (outTwin === twin) + ' is flow record ' + (outTwin === outRow));
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
        System.debug(head + 'after the exception ' + one(row) + ' twin ' + one(twin));
    }
}
List<String> ways = new List<String>{ 'create', 'class', 'namespace', 'parameter', 'invocations' };
for (String way : ways) {
    for (String mode : new List<String>{ 'none', 'rec_set', 'rec_set_num', 'rec_add', 'rec_replace', 'sub_rec', 'rec_share_twin', 'rec_copy', 'rec_copy_add', 'own_then_rec', 'own_then_twin' }) run(way, mode, true);
}
for (String mode : new List<String>{ 'rec_replace', 'rec_share_twin', 'own_then_rec', 'own_then_twin' }) {
    run('create', mode, false);
}

// Does the flow see what Apex changes between handing a record over and starting the flow?
for (String way : new List<String>{ 'create', 'class', 'namespace' }) {
    Account row = new Account(Site = 'start');
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => 'none', 'vRec' => row };
    Flow.Interview f = way == 'create' ? Flow.Interview.createInterview('Sb_Share', inputs)
        : way == 'namespace' ? Flow.Interview.createInterview('', 'Sb_Share', inputs)
        : new Flow.Interview.Sb_Share(inputs);
    row.Site = 'changed';
    f.start();
    System.debug('before start ' + way + ' ' + one(f.getVariableValue('vRec')));
    row.Site = 'changed again';
    System.debug('after start ' + way + ' ' + one(f.getVariableValue('vRec')));
    Account got = (Account) f.getVariableValue('vRec');
    got.Site = 'through the output';
    System.debug('output written ' + way + ' caller ' + one(row) + ' again ' + one(f.getVariableValue('vRec')) + ' same ' + (got === f.getVariableValue('vRec')));
}
for (String way : new List<String>{ 'parameter', 'invocations' }) {
    Account row = new Account(Site = 'start');
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => 'none', 'vRec' => row };
    Invocable.Action act = Invocable.Action.createCustomAction('flow', 'Sb_Share');
    if (way == 'parameter') act.setInvocationParameter('vMode', 'none').setInvocationParameter('vRec', row);
    else act.setInvocations(new List<Map<String, Object>>{ inputs });
    row.Site = 'changed';
    Invocable.Action.Result result = act.invoke()[0];
    Account got = (Account) result.getOutputParameters().get('vRec');
    System.debug('before invoke ' + way + ' ' + result.isSuccess() + ' ' + one(got) + ' is caller ' + (got === row));
    row.Site = 'changed again';
    System.debug('after invoke ' + way + ' ' + one(got));
}

// Two invocations of one call that hold the same record.
Account shared = new Account(Site = 'start', NumberOfEmployees = 1);
Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => 'rec_add', 'vRec' => shared };
Invocable.Action two = Invocable.Action.createCustomAction('flow', 'Sb_Share');
two.setInvocations(new List<Map<String, Object>>{ inputs, inputs });
for (Invocable.Action.Result r : two.invoke()) {
    System.debug('two ' + r.isSuccess() + ' ' + one(r.getOutputParameters().get('vRec')));
}
System.debug('two caller ' + one(shared));
