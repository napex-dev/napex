// What an action, a subflow, a field, getVariableValue and a text template see of a number variable's written default, alone and with a number added, and of a literal 0 or 1 added.
String show(Object v) {
    if (v == null) return 'null';
    return v instanceof Decimal ? v + ' s' + ((Decimal) v).scale() : '' + v;
}
String field(Object row, String name) {
    return row == null ? 'no record' : show(((SObject) row).get(name));
}
void run(String mode, String source, Map<String, Object> given, String label) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode, 'vRec' => new Sb_Prior__c(), 'vForm' => new Sb_Formula__c(), 'vFine' => new Sb_Fine__c() };
    inputs.putAll(given);
    String head = mode + ' ' + label + ' -> ';
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Pass', inputs);
        f.start();
        Object rec = f.getVariableValue('vRec');
        Object form = f.getVariableValue('vForm');
        Object fine = f.getVariableValue('vFine');
        System.debug(head + 'variable ' + show(f.getVariableValue(source)) + ', action ' + f.getVariableValue('vSeen') + ', returned ' + show(f.getVariableValue('vReturned'))
            + ', subflow ' + f.getVariableValue('vChildSeen') + ', back ' + show(f.getVariableValue(source == 'vS' ? 'vMidS' : 'vMid2'))
            + ', currency2 ' + field(rec, 'Money__c') + ', number2 ' + field(form, 'Amount__c') + ', number10 ' + field(fine, 'Fine__c') + ', currency8 ' + field(fine, 'FineMoney__c')
            + ', text ' + f.getVariableValue('vText'));
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
Map<String, Object> added = new Map<String, Object>{ 'int3' => 3, 'dec300' => Decimal.valueOf('3.00'), 'int0' => 0, 'dec000' => Decimal.valueOf('0.00') };
for (String v : new List<String>{ 'vD0', 'vD1', 'vD300', 'vD325' }) {
    run('q_' + v, v, new Map<String, Object>(), 'default');
    for (String k : added.keySet()) run('q_' + v + '_by', v, new Map<String, Object>{ 'vBy' => added.get(k) }, k);
}
Map<String, Object> starts = new Map<String, Object>{ 'int3' => 3, 'dec300' => Decimal.valueOf('3.00'), 'dec325' => Decimal.valueOf('3.25'), 'int0' => 0, 'int1' => 1 };
for (String s : starts.keySet()) {
    run('x_none', 'vX', new Map<String, Object>{ 'vX' => starts.get(s) }, s);
    run('x_l0', 'vX', new Map<String, Object>{ 'vX' => starts.get(s) }, s);
    run('x_l1', 'vX', new Map<String, Object>{ 'vX' => starts.get(s) }, s);
    for (String k : added.keySet()) run('x_by', 'vX', new Map<String, Object>{ 'vX' => starts.get(s), 'vBy' => added.get(k) }, s + ' ' + k);
}
run('x_l0', 'vX', new Map<String, Object>(), 'null');
run('x_l1', 'vX', new Map<String, Object>(), 'null');
