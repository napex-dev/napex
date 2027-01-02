// Which problem each method reports first for an 18-character Id with a wrong suffix beside a null date or interval.
BusinessHours dflt = [SELECT Id FROM BusinessHours WHERE IsDefault = true];
Id day = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Day'].Id;
Id off = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Off'].Id;
Datetime t = Datetime.newInstanceGmt(2025, 6, 4, 10, 0, 0);
Datetime noTime = null;
Long noLong = null;
String clean(String s) { for (Id i : new List<Id>{ day, off }) { for (String w : new List<String>{ String.valueOf(i), String.valueOf(i).toLowerCase(), String.valueOf(i).left(15) }) s = s.replace(w, '<id>'); } return s.replace(String.valueOf(day).left(15), '<id15>'); }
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
String wrong = String.valueOf(day).left(15) + 'ZZZ';
for (List<String> id : new List<List<String>>{ new List<String>{ 'real', wrong }, new List<String>{ 'unknown', '01m000000000000ZZZ' }, new List<String>{ 'account', '001000000000000ZZZ' } }) {
    String hours = id[1];
    calls(id[0] + ' wrong suffix', hours, t, t.addHours(1), 3600000L);
    calls(id[0] + ' wrong suffix, null start', hours, null, t, 3600000L);
    calls(id[0] + ' wrong suffix, null end and interval', hours, t, noTime, noLong);
    calls(id[0] + ' wrong suffix, all null', hours, noTime, noTime, noLong);
}
