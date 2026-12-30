// The scale a Decimal from Apex has when a flow passes it on to an invocable action, or to a subflow and back, with and without an Assign or Add in between.
String show(Object v) {
    if (v == null) return 'null';
    return v instanceof Decimal ? v + ' s' + ((Decimal) v).scale() : '' + v;
}
Map<String, Object> given = new Map<String, Object>{
    'int3' => 3, 'dec3' => Decimal.valueOf('3'), 'dec30' => Decimal.valueOf('3.0'), 'dec300' => Decimal.valueOf('3.00'),
    'dec125' => Decimal.valueOf('1.25'), 'dec1255' => Decimal.valueOf('1.255'), 'long' => Decimal.valueOf('1.23456789'), 'dbl3' => (Double) 3, 'null' => null
};
void run(String mode, String variable, String value, Object more) {
    String head = mode + ' ' + value + ' ' + more + ' -> ';
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode };
    try {
        if (value != 'null') {
            if (variable == 'vRec') inputs.put(variable, new Sb_Prior__c(Money__c = (Decimal) given.get(value)));
            else inputs.put(variable, given.get(value));
        }
        if (more != null) inputs.put('vBy', more);
        Flow.Interview f = Flow.Interview.createInterview('Sb_Pass', inputs);
        f.start();
        String mid = variable == 'vN2' ? 'vMid2' : variable == 'vN0' ? 'vMid0' : 'vMidC';
        String held = variable == 'vRec' ? show(((SObject) f.getVariableValue('vRec')).get('Money__c')) : show(f.getVariableValue(variable));
        System.debug(head + 'variable ' + held + ', mid ' + show(f.getVariableValue(mid)) + ', action saw ' + f.getVariableValue('vSeen') + ', returned ' + show(f.getVariableValue('vReturned'))
            + ', child out ' + show(f.getVariableValue('vOut')) + ', child action saw ' + f.getVariableValue('vChildSeen'));
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String k : new List<String>{ 'n2', 'n0', 'cur' }) {
    String variable = k == 'n2' ? 'vN2' : k == 'n0' ? 'vN0' : 'vCur';
    for (String value : new List<String>{ 'int3', 'dec3', 'dec30', 'dec300', 'dec125', 'dec1255', 'long', 'dbl3', 'null' }) {
        run('see_' + k, variable, value, null);
        run('assign_see_' + k, variable, value, null);
        run('add_see_' + k, variable, value, 0);
        run('sub_none_' + k, variable, value, null);
        run('sub_assign_' + k, variable, value, null);
        run('sub_add_' + k, variable, value, null);
        run('add_sub_' + k, variable, value, 0);
        run('plain', variable, value, null);
    }
}
for (String value : new List<String>{ 'int3', 'dec3', 'dec30', 'dec300', 'dec125', 'dec1255', 'long', 'dbl3', 'null' }) {
    if (value != 'int3' && value != 'dbl3') run('see_field', 'vRec', value, null);
}
run('see_lit', 'vN2', 'null', null);
