// The five methods of BusinessHours with null, short, unknown, wrong and non-Id arguments.
BusinessHours dflt = [SELECT Id FROM BusinessHours WHERE IsDefault = true];
Id day = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Day'].Id;
Id off = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Off'].Id;
Datetime t = Datetime.newInstanceGmt(2025, 6, 4, 10, 0, 0);
Datetime noTime = null;
Long noLong = null;
String clean(String s) { for (Id i : new List<Id>{ day, off }) { for (String w : new List<String>{ String.valueOf(i), String.valueOf(i).toLowerCase(), String.valueOf(i).left(15) }) s = s.replace(w, '<id>'); } return s; }
void calls(String label, String hours, Datetime d, Datetime e, Long ms) {
    for (String m : new List<String>{ 'add', 'addGmt', 'diff', 'isWithin', 'nextStartDate' }) {
        String out;
        try {
            Object r;
            if (m == 'add') r = BusinessHours.add(hours, d, ms);
            if (m == 'addGmt') r = BusinessHours.addGmt(hours, d, ms);
            if (m == 'diff') r = BusinessHours.diff(hours, d, e);
            if (m == 'isWithin') r = BusinessHours.isWithin(hours, d);
            if (m == 'nextStartDate') r = BusinessHours.nextStartDate(hours, d);
            out = r instanceof Datetime ? ((Datetime) r).formatGmt('yyyy-MM-dd HH:mm:ss') : String.valueOf(r);
        } catch (Exception x) {
            out = x.getTypeName() + ': ' + clean(x.getMessage());
        }
        System.debug(label + ' ' + m + ' = ' + out);
    }
}
calls('good', day, t, t.addHours(1), 3600000L);
calls('short id', String.valueOf(day).left(15), t, t.addHours(1), 3600000L);
calls('lower-case id', String.valueOf(day).toLowerCase(), t, t.addHours(1), 3600000L);
calls('null id', null, t, t.addHours(1), 3600000L);
calls('empty id', '', t, t.addHours(1), 3600000L);
calls('text id', 'abc', t, t.addHours(1), 3600000L);
calls('name', 'Default', t, t.addHours(1), 3600000L);
calls('unknown id', '01m000000000000AAA', t, t.addHours(1), 3600000L);
calls('account id', '001000000000000AAA', t, t.addHours(1), 3600000L);
calls('null start', day, null, t, 3600000L);
calls('null end', day, t, noTime, noLong);
calls('null start, null id', null, noTime, noTime, noLong);
calls('inactive', off, t, t.addHours(1), 3600000L);
calls('default row', dflt.Id, t, t.addHours(1), 3600000L);
// which argument is looked at first, for each kind of bad id with a null beside it
calls('empty id, null start', '', null, t, 3600000L);
calls('text id, null start', 'abc', null, t, 3600000L);
calls('unknown id, null start', '01m000000000000AAA', null, t, 3600000L);
calls('account id, null start', '001000000000000AAA', null, t, 3600000L);
calls('unknown id, null end', '01m000000000000AAA', t, noTime, noLong);
calls('text id, null end', 'abc', t, noTime, noLong);
calls('short unknown id', '01m000000000000', t, t.addHours(1), 3600000L);
calls('sixteen characters', '01m000000000000A', t, t.addHours(1), 3600000L);
calls('wrong suffix', '01m000000000000ZZZ', t, t.addHours(1), 3600000L);
calls('end before start', day, t, t.addHours(-1), -3600000L);
