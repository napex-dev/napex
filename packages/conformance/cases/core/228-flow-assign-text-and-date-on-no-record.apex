// A flow's Assign of a text, a date and nothing to a field of a record variable that holds no record.
void run(String mode, String text, Date day) {
    String head = mode + ' ' + (text == null ? 'null' : '[' + text + ']') + ' ' + day + ' -> ';
    String variable = mode.startsWith('account') ? 'vAcc' : 'vForm';
    String name = mode.startsWith('note') ? 'Note__c' : mode.startsWith('day') ? 'Day__c' : 'Name';
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode };
    if (text != null) inputs.put('vText', text);
    if (day != null) inputs.put('vDay', day);
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Blank', inputs);
        f.start();
        SObject out = (SObject) f.getVariableValue(variable);
        if (out == null) {
            System.debug(head + 'null record');
            return;
        }
        Object v = out.get(name);
        List<String> held = new List<String>(out.getPopulatedFieldsAsMap().keySet());
        System.debug(head + (v == null ? 'null' : '[' + v + ']') + ' held ' + held);
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String k : new List<String>{ 'note', 'name', 'account' }) {
    for (String m : new List<String>{ '_var', '_lit_var' }) {
        run(k + m, 'y', null);
        run(k + m, '', null);
        run(k + m, null, null);
    }
    run(k + '_lit', null, null);
    run(k + '_empty', null, null);
}
for (String m : new List<String>{ '_var', '_lit_var' }) {
    run('day' + m, null, Date.newInstance(2024, 3, 1));
    run('day' + m, null, null);
}
run('day_lit', null, null);
