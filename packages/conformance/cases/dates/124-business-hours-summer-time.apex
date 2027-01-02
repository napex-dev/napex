// The five methods of BusinessHours over the days summer time starts and ends, in Los Angeles and Copenhagen, with hours in, before and around the skipped and repeated hour.
Map<String, Id> ids = new Map<String, Id>();
for (BusinessHours b : [SELECT Id, Name FROM BusinessHours]) ids.put(b.Name, b.Id);
String g(Datetime d) { return d == null ? 'null' : d.formatGmt('MM-dd HH:mm'); }
Long h = 3600000L;
// one line per hours and change: which quarter hours are open, where the next start is from each, what whole intervals reach
void change(String name, String label, Datetime fromGmt) {
    Id hours = ids.get(name);
    String open = '';
    List<String> nexts = new List<String>();
    for (Integer i = 0; i < 32; i++) {
        Datetime d = fromGmt.addMinutes(15 * i);
        open += BusinessHours.isWithin(hours, d) ? '1' : '0';
        String n = g(BusinessHours.nextStartDate(hours, d));
        if (n != g(d) && !nexts.contains(n)) nexts.add(n);
    }
    System.debug(name + ' ' + label + ' open from ' + g(fromGmt) + ' ' + open + ' next ' + String.join(nexts, ', '));
    Datetime before = fromGmt.addHours(-24);
    Datetime after = fromGmt.addHours(48);
    System.debug(name + ' ' + label + ' diff 72h ' + BusinessHours.diff(hours, before, after) + ' day ' + BusinessHours.diff(hours, fromGmt.addHours(-4), fromGmt.addHours(20)) + ' in window ' + BusinessHours.diff(hours, fromGmt, fromGmt.addHours(8)) + ' back ' + BusinessHours.diff(hours, fromGmt.addHours(8), fromGmt));
    for (Decimal n : new List<Decimal>{ 0.5, 1, 1.5, 2, 3, 4, 5, 8, 24 }) {
        Long ms = (n * h).longValue();
        Datetime start = fromGmt.addHours(-2);
        Datetime late = fromGmt.addHours(10);
        System.debug(name + ' ' + label + ' ' + n + 'h add ' + g(BusinessHours.add(hours, start, ms)) + ' gmt ' + g(BusinessHours.addGmt(hours, start, ms)) + ' sub ' + g(BusinessHours.add(hours, late, -ms)) + ' gmt ' + g(BusinessHours.addGmt(hours, late, -ms)));
    }
    for (Integer m = 0; m <= 180; m += 30) {
        Datetime s = fromGmt.addMinutes(m);
        System.debug(name + ' ' + label + ' from ' + g(s) + ' +30m ' + g(BusinessHours.add(hours, s, 1800000L)) + ' +1h ' + g(BusinessHours.add(hours, s, h)) + ' -30m ' + g(BusinessHours.add(hours, s, -1800000L)) + ' diff1h ' + BusinessHours.diff(hours, s, s.addHours(1)));
    }
}
// Los Angeles skips 2:00 on 2025-03-09 (10:00 GMT) and repeats 1:00 on 2025-11-02 (09:00 GMT)
for (String name : new List<String>{ 'Default', 'Sb Dawn', 'Sb Gap End', 'Sb Gap Start' }) {
    change(name, 'spring', Datetime.newInstanceGmt(2025, 3, 9, 7, 0, 0));
    change(name, 'autumn', Datetime.newInstanceGmt(2025, 11, 2, 6, 0, 0));
}
// Copenhagen changes at 01:00 GMT on 2026-03-29 and 2026-10-25
change('Sb Round', 'spring', Datetime.newInstanceGmt(2026, 3, 28, 22, 0, 0));
change('Sb Round', 'autumn', Datetime.newInstanceGmt(2026, 10, 24, 22, 0, 0));
// next transaction
Map<String, Id> ids = new Map<String, Id>();
for (BusinessHours b : [SELECT Id, Name FROM BusinessHours]) ids.put(b.Name, b.Id);
String g(Datetime d) { return d == null ? 'null' : d.formatGmt('yyyy-MM-dd EEE HH:mm'); }
Long h = 3600000L;
// hours closed over the change: a weekend in Copenhagen, and evenings in Los Angeles
for (String name : new List<String>{ 'Sb Day', 'Sb Evening' }) {
    Id hours = ids.get(name);
    for (Datetime friday : new List<Datetime>{ Datetime.newInstanceGmt(2025, 3, 7, 14, 0, 0), Datetime.newInstanceGmt(2025, 3, 28, 14, 0, 0), Datetime.newInstanceGmt(2025, 10, 24, 13, 0, 0), Datetime.newInstanceGmt(2025, 10, 31, 14, 0, 0) }) {
        Datetime monday = friday.addDays(3);
        System.debug(name + ' ' + g(friday) + ' diff ' + BusinessHours.diff(hours, friday, monday) + ' add1h ' + g(BusinessHours.add(hours, friday, h)) + ' add9h ' + g(BusinessHours.add(hours, friday, 9 * h)) + ' addGmt9h ' + g(BusinessHours.addGmt(hours, friday, 9 * h)) + ' sub9h ' + g(BusinessHours.add(hours, monday, -9 * h)) + ' next ' + g(BusinessHours.nextStartDate(hours, friday.addDays(1))) + ' ' + g(BusinessHours.nextStartDate(hours, friday.addDays(2))) + ' within ' + BusinessHours.isWithin(hours, monday.addHours(-1)) + BusinessHours.isWithin(hours, monday));
    }
}
// long intervals across both changes of a year
for (String name : new List<String>{ 'Default', 'Sb Round', 'Sb Day', 'Sb Dawn' }) {
    Id hours = ids.get(name);
    Datetime s = Datetime.newInstanceGmt(2026, 1, 5, 12, 0, 0);
    for (Integer n : new List<Integer>{ 100, 500, 2000, 6000 }) System.debug(name + ' +' + n + 'h ' + g(BusinessHours.add(hours, s, n * h)) + ' gmt ' + g(BusinessHours.addGmt(hours, s, n * h)));
    System.debug(name + ' year ' + BusinessHours.diff(hours, Datetime.newInstanceGmt(2026, 1, 1, 12, 0, 0), Datetime.newInstanceGmt(2027, 1, 1, 12, 0, 0)));
}
