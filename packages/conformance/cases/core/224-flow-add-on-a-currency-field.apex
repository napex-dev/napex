// A flow's Add and Subtract on a Currency field of a record variable (scale 2 and scale 0, with Assign beside them), and on a field of a record variable that holds no record.
Boolean fromNothing = false;
String show(Object v) {
    if (v == null) return 'null';
    if (v instanceof Date) return fromNothing ? 'today' + Date.today().daysBetween((Date) v) : '' + v;
    if (v instanceof Decimal) return v + ' s' + ((Decimal) v).scale();
    return '' + v;
}
void run(String tag, String mode, String name, SObject row, Decimal more) {
    String variable = name == 'Money__c' ? 'vRec' : name == 'AnnualRevenue' || name == 'NumberOfEmployees' ? 'vAcc' : 'vForm';
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode };
    if (row != null) inputs.put(variable, row);
    if (more != null) inputs.put(mode.endsWith('_cur') ? 'vByCur' : 'vBy', more);
    String head = tag + ' ' + mode + ' ' + (row == null ? 'no record' : '' + row.get(name)) + ' ' + more + ' -> ';
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Money', inputs);
        f.start();
        SObject out = (SObject) f.getVariableValue(variable);
        if (out == null) {
            System.debug(head + 'null record');
            return;
        }
        fromNothing = row == null || row.get(name) == null;
        List<String> held = new List<String>(out.getPopulatedFieldsAsMap().keySet());
        held.sort();
        System.debug(head + show(out.get(name)) + ' held ' + held);
        fromNothing = false;
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
SObject money(Decimal v) {
    return new Sb_Prior__c(Money__c = v);
}
SObject revenue(Decimal v) {
    return new Account(AnnualRevenue = v);
}
for (String op : new List<String>{ 'add', 'sub' }) {
    String m = op + '_money';
    run('1', m, 'Money__c', money(10), 3);
    run('2', m, 'Money__c', money(null), 3);
    run('3', m, 'Money__c', new Sb_Prior__c(), 3);
    run('4', m, 'Money__c', money(10), null);
    run('5', m, 'Money__c', money(null), null);
    for (String d : new List<String>{ '0.5', '0.005', '0.015', '0.025', '-0.005', '0.0049999999', '-0.015' }) {
        run('6', m, 'Money__c', money(0), Decimal.valueOf(d));
    }
    run('7', m, 'Money__c', money(Decimal.valueOf('1.23456789')), 0);
    run('8', m, 'Money__c', money(Decimal.valueOf('1.23456789')), null);
    run('9', m, 'Money__c', money(Decimal.valueOf('99999999.99')), Decimal.valueOf('0.01'));
    run('10', m + '_cur', 'Money__c', money(10), Decimal.valueOf('1.255'));
    run('11', m + '_twice', 'Money__c', money(0), Decimal.valueOf('0.004'));
    run('12', m + '_twice', 'Money__c', money(0), Decimal.valueOf('0.005'));
    run('13', m + '_lit', 'Money__c', money(1), null);
    String r = op + '_rev';
    run('1', r, 'AnnualRevenue', revenue(10), 3);
    run('2', r, 'AnnualRevenue', revenue(null), 3);
    run('3', r, 'AnnualRevenue', new Account(), 3);
    run('4', r, 'AnnualRevenue', revenue(10), null);
    run('5', r, 'AnnualRevenue', revenue(null), null);
    for (String d : new List<String>{ '0.5', '1.5', '2.5', '-0.5', '-1.5', '0.4999999999', '0.005' }) {
        run('6', r, 'AnnualRevenue', revenue(0), Decimal.valueOf(d));
    }
    run('7', r, 'AnnualRevenue', revenue(Decimal.valueOf('1.23456789')), 0);
    run('8', r, 'AnnualRevenue', revenue(Decimal.valueOf('1.23456789')), null);
    run('10', r + '_cur', 'AnnualRevenue', revenue(10), Decimal.valueOf('1.5'));
    run('11', r + '_twice', 'AnnualRevenue', revenue(0), Decimal.valueOf('0.4'));
    run('12', r + '_twice', 'AnnualRevenue', revenue(0), Decimal.valueOf('0.5'));
    run('13', r + '_lit', 'AnnualRevenue', revenue(1), null);
}
for (String d : new List<String>{ '0.005', '2.5', '1.23456789' }) {
    run('14', 'assign_money', 'Money__c', money(0), Decimal.valueOf(d));
    run('14', 'assign_rev', 'AnnualRevenue', revenue(0), Decimal.valueOf(d));
}
run('14', 'assign_money', 'Money__c', money(5), null);
for (String op : new List<String>{ 'add', 'sub' }) {
    for (Decimal more : new List<Decimal>{ 3, Decimal.valueOf('1.005'), 0, null }) {
        run('15', op + '_amount', 'Amount__c', null, more);
        run('16', op + '_day', 'Day__c', null, more);
        run('17', op + '_emp', 'NumberOfEmployees', null, more);
        run('18', op + '_money', 'Money__c', null, more);
        run('19', op + '_rev', 'AnnualRevenue', null, more);
    }
    run('20', op + '_amount', 'Amount__c', new Sb_Formula__c(), null);
    run('21', op + '_day', 'Day__c', new Sb_Formula__c(), null);
    run('22', op + '_emp', 'NumberOfEmployees', new Account(), null);
}
run('23', 'assign_amount', 'Amount__c', null, null);
run('23', 'assign_amount', 'Amount__c', null, 3);
run('23', 'assign_emp', 'NumberOfEmployees', null, null);
run('23', 'assign_money', 'Money__c', null, null);
