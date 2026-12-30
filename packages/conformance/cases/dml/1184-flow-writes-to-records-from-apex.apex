// What a flow's writes to a record, a list of records and a subflow's inputs do to the records Apex passed in, for each way Apex starts a flow.
Integer made = 0;
String one(Object o) {
    if (o == null) return 'null';
    Account a = (Account) o;
    return String.valueOf(a.get('Site')) + '/' + a.get('NumberOfEmployees') + (a.Id == null ? '' : '/saved');
}
String many(Object o) {
    if (o == null) return 'null';
    List<String> parts = new List<String>();
    for (Account a : (List<Account>) o) parts.add(one(a));
    return String.join(parts, ', ');
}
void run(String way, String mode) {
    Boolean action = way == 'parameter' || way == 'invocations';
    made++;
    Account row = new Account(Name = 'Sb row ' + made, Site = 'start', NumberOfEmployees = 1);
    Account twin = new Account(Name = 'Sb twin ' + made, Site = 'twin', NumberOfEmployees = 2);
    Account a = new Account(Name = 'Sb first ' + made, Site = 'a');
    Account b = new Account(Name = 'Sb second ' + made, Site = 'b');
    List<Account> rows = new List<Account>{ a, b };
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode, 'vRec' => row, 'vTwin' => twin, 'vList' => rows };
    String head = way + ' ' + mode + ' ';
    if (action && !mode.contains('list')) inputs.remove('vList');
    try {
        Object outRow;
        Object outRows;
        if (way == 'create' || way == 'namespace' || way == 'class') {
            Flow.Interview f = way == 'create' ? Flow.Interview.createInterview('Sb_Share', inputs)
                : way == 'namespace' ? Flow.Interview.createInterview('', 'Sb_Share', inputs)
                : new Flow.Interview.Sb_Share(inputs);
            f.start();
            outRow = f.getVariableValue('vRec');
            outRows = f.getVariableValue('vList');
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
                System.debug(head + 'after the failure ' + one(row) + ' list ' + many(rows));
                return;
            }
            outRow = result.getOutputParameters().get('vRec');
            outRows = result.getOutputParameters().get('vList');
        }
        System.debug(head + 'caller record ' + one(row) + ' twin ' + one(twin));
        System.debug(head + 'caller list ' + many(rows) + ' first ' + one(a) + ' in map ' + (inputs.get('vRec') === row));
        System.debug(head + 'flow record ' + one(outRow) + ' is caller ' + (outRow === row) + ' is twin ' + (outRow === twin));
        System.debug(head + 'flow list ' + many(outRows) + ' is caller ' + (outRows === rows) + (outRows == null ? '' : ' first is caller ' + (((List<Account>) outRows)[0] === a)));
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
        System.debug(head + 'after the exception ' + one(row) + ' list ' + many(rows));
    }
}
List<String> modes = new List<String>{ 'none', 'rec_set', 'rec_set_num', 'rec_add', 'rec_replace', 'rec_create', 'sub_rec', 'list_loop', 'list_add', 'list_add_set', 'list_create', 'sub_list' };
for (String way : new List<String>{ 'create', 'class', 'parameter', 'invocations' }) {
    for (String mode : modes) run(way, mode);
}
for (String mode : new List<String>{ 'rec_set', 'list_loop' }) run('namespace', mode);

// Does the flow see what Apex changes between handing a record over and starting the flow?
for (String way : new List<String>{ 'create', 'class' }) {
    Account row = new Account(Site = 'start');
    List<Account> rows = new List<Account>{ new Account(Site = 'a') };
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => 'none', 'vRec' => row, 'vList' => rows };
    Flow.Interview f = way == 'create' ? Flow.Interview.createInterview('Sb_Share', inputs) : new Flow.Interview.Sb_Share(inputs);
    row.Site = 'changed';
    rows.add(new Account(Site = 'late'));
    f.start();
    System.debug('before start ' + way + ' ' + one(f.getVariableValue('vRec')) + ' list ' + many(f.getVariableValue('vList')));
    row.Site = 'changed again';
    rows[0].Site = 'item again';
    System.debug('after start ' + way + ' ' + one(f.getVariableValue('vRec')) + ' list ' + many(f.getVariableValue('vList')));
    Account got = (Account) f.getVariableValue('vRec');
    got.Site = 'through the output';
    System.debug('output written ' + way + ' caller ' + one(row) + ' again ' + one(f.getVariableValue('vRec')) + ' same ' + (got === f.getVariableValue('vRec')));
}
Account row = new Account(Site = 'start');
Invocable.Action act = Invocable.Action.createCustomAction('flow', 'Sb_Share');
act.setInvocationParameter('vMode', 'none').setInvocationParameter('vRec', row);
row.Site = 'changed';
Invocable.Action.Result result = act.invoke()[0];
Account got = (Account) result.getOutputParameters().get('vRec');
System.debug('before invoke ' + result.isSuccess() + ' ' + one(got) + ' is caller ' + (got === row));
row.Site = 'changed again';
System.debug('after invoke ' + one(got));

// The lists an Invocable.Action of a flow takes for a record collection input.
Map<String, Object> lists = new Map<String, Object>{
    'accounts' => new List<Account>{ new Account(Site = 'a') },
    'sobjects' => new List<SObject>{ new Account(Site = 'a') },
    'objects' => new List<Object>{ new Account(Site = 'a') },
    'empty' => new List<Account>(),
    'nothing' => null
};
for (String kind : new List<String>{ 'accounts', 'sobjects', 'objects', 'empty', 'nothing' }) {
    try {
        Invocable.Action.Result r = Invocable.Action.createCustomAction('flow', 'Sb_Share')
            .setInvocationParameter('vMode', 'none').setInvocationParameter('vList', lists.get(kind)).invoke()[0];
        System.debug('list input ' + kind + ' ' + (r.isSuccess() ? many(r.getOutputParameters().get('vList')) : r.getErrors()[0].getCode() + ' ' + r.getErrors()[0].getMessage()));
    } catch (Exception e) {
        System.debug('list input ' + kind + ' ' + e.getTypeName() + ' ' + e.getMessage());
    }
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

// The loop's own variable, in place of the loop's name.
run('create', 'list_loop_var');
run('class', 'list_loop_var');
