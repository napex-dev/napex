// What a flow passes on of an Integer an Apex action returns, of a whole number field and of a date written in the flow.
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
for (Integer n : new List<Integer>{ 0, 3, 9999999, 10000000, 123456789, null }) {
    run('x_out', 'vX', new Map<String, Object>{ 'vBy' => n }, 'integer output ' + n);
    run('x_outA', 'vX', new Map<String, Object>{ 'vBy' => n }, 'integer output assigned ' + n);
    Map<String, Object> account = new Map<String, Object>{ 'vAcc' => new Account(NumberOfEmployees = n) };
    run('x_fld', 'vX', account, 'field ' + n);
    run('x_fldadd', 'vX', account, 'field to null ' + n);
}
String dated(Object v) {
    return v == null ? 'null' : v + ' date ' + (v instanceof Date) + ' ' + JSON.serialize(v);
}
for (String mode : new List<String>{ 'date_lit', 'date_given', 'date_add' }) {
    try {
        Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode };
        if (mode == 'date_given') inputs.put('vDay', Date.newInstance(2024, 1, 5));
        if (mode == 'date_add') inputs.put('vBy', 1);
        Flow.Interview f = Flow.Interview.createInterview('Sb_Pass', inputs);
        f.start();
        System.debug(mode + ' -> variable ' + dated(f.getVariableValue('vDay')) + ', action ' + f.getVariableValue('vSeen') + ', subflow ' + f.getVariableValue('vChildSeen')
            + ', back ' + dated(f.getVariableValue('vMidDay')) + ', text ' + f.getVariableValue('vText'));
    } catch (Exception e) {
        System.debug(mode + ' -> ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
