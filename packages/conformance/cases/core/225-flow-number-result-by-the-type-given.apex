// How the number a flow's Add, Subtract or Assign leaves prints, by the Apex type and scale of what was given on either side: a Number variable, a Currency variable, a Number field and a Currency field.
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
    for (String start : new List<String>{ 'int10', 'dec10', 'dec100', 'dec1000', 'dec105', 'dbl10', 'null' }) {
        for (String more : new List<String>{ 'int3', 'dec3', 'dec30', 'dec300', 'dec15', 'dec125', 'dbl3', 'dbl15', 'null' }) {
            run('add_' + t, t, start, more);
        }
    }
    for (String more : new List<String>{ 'int3', 'dec3', 'dec30', 'dec300', 'dec15', 'dec125', 'dbl3', 'dbl15', 'null' }) {
        run('assign_' + t, t, 'dec105', more);
    }
    for (String start : new List<String>{ 'int10', 'dec100', 'null' }) {
        for (String more : new List<String>{ 'int3', 'dec3', 'dec300', 'dbl3', 'null' }) {
            run('subtract_' + t, t, start, more);
        }
    }
}
for (String t : new List<String>{ 'money', 'amount' }) {
    run('add_' + t, t, 'none', 'int3');
    run('add_' + t, t, 'none', 'dec3');
    run('assign_' + t, t, 'none', 'int3');
    run('assign_' + t, t, 'none', 'dec3');
    run('assign_' + t, t, 'none', 'dec300');
}
