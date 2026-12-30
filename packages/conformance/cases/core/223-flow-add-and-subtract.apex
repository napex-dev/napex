// A flow's Add and Subtract on a Number, a Currency and a Date: with null on either side, fractions against the scale of the variable, and on the fields of a record variable.
Boolean dateFromNothing = false;
String show(Object v) {
    if (v == null) return 'null';
    if (dateFromNothing) return 'today' + Date.today().daysBetween(Date.valueOf(String.valueOf(v)));
    return v instanceof Decimal ? v + ' s' + ((Decimal) v).scale() : '' + v;
}
void run(String tag, String mode, String target, Object start, Object more) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode };
    if (start != null) inputs.put(target, start);
    if (more != null) inputs.put(mode.endsWith('_cur_by') ? 'vByCur' : mode.endsWith('_n0_by') ? 'vByN0' : 'vBy', more);
    String head = tag + ' ' + mode + ' ' + start + ' ' + more + ' -> ';
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Calc', inputs);
        f.start();
        dateFromNothing = target == 'vDate' && start == null;
        System.debug(head + show(f.getVariableValue(target)));
        dateFromNothing = false;
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
List<String> numbers = new List<String>{ 'vN0', 'vN2', 'vN5', 'vCur' };
for (String op : new List<String>{ 'add', 'sub' }) {
    for (String t : numbers) {
        String m = op + '_' + t;
        run('1', m, t, 10, 3);
        run('2', m, t, null, 3);
        run('3', m, t, 10, null);
        run('4', m, t, null, null);
        for (String d : new List<String>{ '0.5', '1.5', '2.5', '-0.5', '0.005', '0.015', '0.025', '-0.005', '0.0049999999', '0.000005' }) {
            run('5', m, t, 0, Decimal.valueOf(d));
        }
        run('6', m, t, Decimal.valueOf('1.23456789'), 0);
        run('7', m, t, Decimal.valueOf('1.23456789'), null);
        run('8', m, t, Decimal.valueOf('99999999.99'), Decimal.valueOf('0.01'));
    }
    run('9', op + '_vDef', 'vDef', null, Decimal.valueOf('0.333'));
    run('9', op + '_vDefCur', 'vDefCur', null, Decimal.valueOf('0.5'));
    run('10', op + '_cur_by', 'vN2', 10, Decimal.valueOf('1.255'));
    run('10', op + '_cur_by', 'vN2', 10, null);
    run('11', op + '_n0_by', 'vCur', Decimal.valueOf('10.25'), Decimal.valueOf('1.5'));
    run('12', op + '_twice', 'vN2', 0, Decimal.valueOf('0.004'));
    run('12', op + '_twice', 'vN2', 0, Decimal.valueOf('0.005'));
    run('12', op + '_twice', 'vN2', null, 3);
    run('13', op + '_self', 'vN2', Decimal.valueOf('1.25'), null);
    run('13', op + '_self', 'vN2', null, null);
    run('14', op + '_lit', 'vN2', 1, null);
    Date day = Date.newInstance(2024, 2, 28);
    String d = op + '_vDate';
    for (String n : new List<String>{ '0', '1', '-1', '366', '0.4', '0.5', '0.9', '1.5', '1.9999', '2.5', '-0.5', '-0.9', '-1.5' }) {
        run('15', d, 'vDate', day, Decimal.valueOf(n));
    }
    run('16', d, 'vDate', day, null);
    run('16', d, 'vDate', null, 3);
    run('16', d, 'vDate', null, null);
    run('17', op + '_date_twice', 'vDate', day, Decimal.valueOf('1.5'));
    run('17', op + '_date_twice', 'vDate', day, Decimal.valueOf('0.5'));
    run('18', op + '_lit_date', 'vDate', day, null);
}
for (String t : numbers) {
    for (String d : new List<String>{ '0.005', '2.5', '1.23456789' }) {
        run('21', 'assign_' + t, t, null, Decimal.valueOf(d));
    }
    run('21', 'assign_' + t, t, 5, null);
}
void field(String mode, String name, Sb_Formula__c row, Object more) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode };
    if (row != null) inputs.put('vRec', row);
    if (more != null) inputs.put('vBy', more);
    String head = '19 ' + mode + ' ' + (row == null ? 'no record' : '' + row.get(name)) + ' ' + more + ' -> ';
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Calc', inputs);
        f.start();
        Sb_Formula__c out = (Sb_Formula__c) f.getVariableValue('vRec');
        dateFromNothing = name == 'Day__c' && (row == null || row.Day__c == null);
        System.debug(head + (out == null ? 'null record' : show(out.get(name))));
        dateFromNothing = false;
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
void employees(String mode, Account row, Object more) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode, 'vAcc' => row };
    if (more != null) inputs.put('vBy', more);
    String head = '20 ' + mode + ' ' + row.NumberOfEmployees + ' ' + more + ' -> ';
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Calc', inputs);
        f.start();
        System.debug(head + ((Account) f.getVariableValue('vAcc')).NumberOfEmployees);
    } catch (Exception e) {
        System.debug(head + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String op : new List<String>{ 'add', 'sub' }) {
    String amount = op + '_rec_Amount__c';
    field(amount, 'Amount__c', new Sb_Formula__c(Amount__c = 10), Decimal.valueOf('1.005'));
    field(amount, 'Amount__c', new Sb_Formula__c(), 3);
    field(amount, 'Amount__c', new Sb_Formula__c(Amount__c = 10), null);
    field(amount, 'Amount__c', null, 3);
    field(amount, 'Amount__c', new Sb_Formula__c(), null);
    String day = op + '_rec_Day__c';
    field(day, 'Day__c', new Sb_Formula__c(Day__c = Date.newInstance(2024, 2, 28)), Decimal.valueOf('1.5'));
    field(day, 'Day__c', new Sb_Formula__c(), 3);
    field(day, 'Day__c', new Sb_Formula__c(Day__c = Date.newInstance(2024, 2, 28)), null);
    employees(op + '_emp', new Account(NumberOfEmployees = 10), Decimal.valueOf('1.5'));
    employees(op + '_emp', new Account(), 3);
    employees(op + '_emp', new Account(NumberOfEmployees = 10), null);
    employees(op + '_emp', new Account(), null);
    field(day, 'Day__c', new Sb_Formula__c(), null);
}
