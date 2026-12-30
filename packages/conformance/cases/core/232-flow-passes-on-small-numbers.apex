// What a flow's action, subflow, fields, getVariableValue and text template see of numbers of three to five decimals, at a variable's scale of 2 and of 10.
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
for (String n : new List<String>{ '0.001', '0.0005', '0.0001', '0.00001', '-0.0005', '-0.00001' }) {
    String k = n.replace('-', 'm').replace('.', 'p');
    run('lit_L' + k, 'vS', new Map<String, Object>(), 'direct');
    for (String v : new List<String>{ 'vS', 'vX' }) {
        String p = v == 'vX' ? 'x' : 's';
        for (String m : new List<String>{ '_set_L', '_add_L', '_one_L', '_null_L' }) run(p + m + k, v, new Map<String, Object>(), 'literal');
        Map<String, Object> types = new Map<String, Object>{ 'decimal' => Decimal.valueOf(n), 'double' => Double.valueOf(n) };
        for (String t : types.keySet()) {
            run(p + '_none', v, new Map<String, Object>{ v => types.get(t) }, t + ' ' + n);
            run(p + '_set', v, new Map<String, Object>{ 'vBy' => types.get(t) }, t + ' ' + n);
            run(p + '_by', v, new Map<String, Object>{ 'vBy' => types.get(t) }, t + ' ' + n + ' to null');
            run(p + '_one', v, new Map<String, Object>{ 'vBy' => types.get(t) }, t + ' ' + n + ' to 1');
            run(p + '_null', v, new Map<String, Object>{ v => types.get(t) }, t + ' ' + n);
        }
    }
}
