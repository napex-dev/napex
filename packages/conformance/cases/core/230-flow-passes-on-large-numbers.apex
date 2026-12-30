// What a flow's action, subflow, fields, getVariableValue and text template see of numbers of seven to nine digits, of rounded sums that large, and of Decimals with more digits than a Double holds.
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
for (String n : new List<String>{ '9999999', '10000000', '123456789' }) {
    for (String m : new List<String>{ 'x_set_L', 'x_add_L', 'x_one_L', 'x_null_L', 'x_frac_L' }) run(m + n, 'vX', new Map<String, Object>(), 'literal');
    run('lit_L' + n, 'vS', new Map<String, Object>(), 'direct');
    Map<String, Object> types = new Map<String, Object>{ 'integer' => Integer.valueOf(n), 'decimal' => Decimal.valueOf(n), 'double' => Double.valueOf(n) };
    for (String k : types.keySet()) {
        run('x_none', 'vX', new Map<String, Object>{ 'vX' => types.get(k) }, k + ' ' + n);
        run('x_set', 'vX', new Map<String, Object>{ 'vBy' => types.get(k) }, k + ' ' + n);
        run('x_by', 'vX', new Map<String, Object>{ 'vBy' => types.get(k) }, k + ' ' + n + ' to null');
        run('x_one', 'vX', new Map<String, Object>{ 'vBy' => types.get(k) }, k + ' ' + n + ' to 1');
        run('x_null', 'vX', new Map<String, Object>{ 'vX' => types.get(k) }, k + ' ' + n);
    }
}
for (String pair : new List<String>{ '9999999 0.995', '9999999 0.994', '10000000 0.555', '10000000 0.004', '123456789 0.555', '12345678 0.125', '9999999 1', '1234567 0.555', '999999 0.995' }) {
    List<String> p = pair.split(' ');
    run('x_by', 'vX', new Map<String, Object>{ 'vX' => Decimal.valueOf(p[0]), 'vBy' => Decimal.valueOf(p[1]) }, 'decimal ' + pair);
    run('x_by', 'vX', new Map<String, Object>{ 'vX' => Double.valueOf(p[0]), 'vBy' => Double.valueOf(p[1]) }, 'double ' + pair);
}
for (String n : new List<String>{ '10000000.555', '12345678901234567.89', '0.12345678901234567891' }) {
    for (String v : new List<String>{ 'vX', 'vS' }) {
        String p = v == 'vX' ? 'x' : 's';
        run(p + '_none', v, new Map<String, Object>{ v => Decimal.valueOf(n) }, 'decimal ' + n);
        run(p + '_set', v, new Map<String, Object>{ 'vBy' => Decimal.valueOf(n) }, 'decimal ' + n);
        run(p + '_by', v, new Map<String, Object>{ 'vBy' => Decimal.valueOf(n) }, 'decimal ' + n + ' to null');
    }
}
