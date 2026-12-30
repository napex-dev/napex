// How the number a flow leaves prints when a number written in the flow is on either side of an Add, or is Assigned.
String show(Object v) {
    if (v == null) return 'null';
    return v instanceof Decimal ? v + ' s' + ((Decimal) v).scale() : '' + v;
}
Map<String, Object> given = new Map<String, Object>{
    'int3' => 3, 'dec3' => Decimal.valueOf('3'), 'dec30' => Decimal.valueOf('3.0'), 'dec300' => Decimal.valueOf('3.00'),
    'dec15' => Decimal.valueOf('1.5'), 'dec125' => Decimal.valueOf('1.25'), 'dbl3' => (Double) 3, 'dbl15' => (Double) 1.5, 'null' => null,
    'int10' => 10, 'dec10' => Decimal.valueOf('10'), 'dec100' => Decimal.valueOf('10.0'), 'dec1000' => Decimal.valueOf('10.00'),
    'dec105' => Decimal.valueOf('10.5'), 'dbl10' => (Double) 10
};
void run(String mode, String target, String start, String more) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode };
    Boolean field = target == 'money' || target == 'amount';
    String variable = target == 'money' ? 'vRec' : target == 'amount' ? 'vForm' : target;
    String name = target == 'money' ? 'Money__c' : 'Amount__c';
    String head = mode + ' ' + start + ' ' + more + ' -> ';
    try {
        if (start != 'none') {
            if (field) {
                SObject row = target == 'money' ? (SObject) new Sb_Prior__c() : (SObject) new Sb_Formula__c();
                row.put(name, given.get(start));
                inputs.put(variable, row);
            } else if (start != 'null') {
                inputs.put(variable, given.get(start));
            }
        }
        if (more != 'null' && more != '-') inputs.put('vBy', given.get(more));
        Flow.Interview f = Flow.Interview.createInterview('Sb_Scale', inputs);
        f.start();
        Object out = f.getVariableValue(variable);
        System.debug(head + (!field ? show(out) : out == null ? 'null record' : show(((SObject) out).get(name))));
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String t : new List<String>{ 'vN', 'vCur', 'money', 'amount' }) {
    for (String l : new List<String>{ 'l3', 'l30', 'l300', 'l325' }) {
        for (String start : new List<String>{ 'int10', 'dec10', 'dec100', 'dec1000', 'dec105', 'dbl10', 'null' }) {
            run('add_' + l + '_' + t, t, start, '-');
        }
        run('assign_' + l + '_' + t, t, 'dec105', '-');
        for (String more : new List<String>{ 'int3', 'dec3', 'dec300', 'dec125', 'dbl3', 'null' }) {
            run(l + '_add_' + t, t, 'null', more);
        }
    }
    run('l3_add_l3_' + t, t, 'null', '-');
    run('l3_add_l325_' + t, t, 'null', '-');
}
for (String t : new List<String>{ 'money', 'amount' }) {
    for (String l : new List<String>{ 'l3', 'l30', 'l300', 'l325' }) {
        run('add_' + l + '_' + t, t, 'none', '-');
        run('assign_' + l + '_' + t, t, 'none', '-');
    }
}
