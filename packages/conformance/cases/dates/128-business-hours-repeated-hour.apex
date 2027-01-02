// Seconds and the repeated hour of summer time: always-open hours with and without holidays, and every method from instants in both 1 o'clocks.
Map<String, Id> ids = new Map<String, Id>();
for (BusinessHours b : [SELECT Id, Name FROM BusinessHours]) ids.put(b.Name, b.Id);
String g(Datetime d) { return d == null ? 'null' : d.formatGmt('MM-dd HH:mm:ss.SSS'); }
void probe(String name, Datetime d) {
    Id hours = ids.get(name);
    System.debug(name + ' ' + g(d) + ' within ' + BusinessHours.isWithin(hours, d) + ' next ' + g(BusinessHours.nextStartDate(hours, d)) + ' add0 ' + g(BusinessHours.add(hours, d, 0L)) + ' add1ms ' + g(BusinessHours.add(hours, d, 1L)) + ' add30m ' + g(BusinessHours.add(hours, d, 1800000L)) + ' sub1ms ' + g(BusinessHours.add(hours, d, -1L)) + ' sub30m ' + g(BusinessHours.add(hours, d, -1800000L)) + ' diff30m ' + BusinessHours.diff(hours, d, d.addMinutes(30)));
}
for (String name : new List<String>{ 'Default', 'Sb Open', 'Sb Recur', 'Sb Round', 'Sb Dawn', 'Sb Evening', 'Sb Off' }) {
    probe(name, Datetime.newInstanceGmt(2025, 6, 4, 10, 20, 30).addSeconds(0));
    probe(name, Datetime.newInstance(Datetime.newInstanceGmt(2025, 6, 8, 2, 20, 30).getTime() + 456));
}
// Los Angeles repeats 1:00 to 2:00: 08:00 and 09:00 GMT on 2025-11-02, and skips 2:00 to 3:00 at 10:00 GMT on 2025-03-09
for (String name : new List<String>{ 'Default', 'Sb Open', 'Sb Dawn', 'Sb Gap End' }) {
    for (Integer m : new List<Integer>{ 450, 480, 510, 540, 570, 600 }) probe(name, Datetime.newInstanceGmt(2025, 11, 2, 0, 0, 0).addMinutes(m));
    for (Integer m : new List<Integer>{ 570, 600, 630 }) probe(name, Datetime.newInstanceGmt(2025, 3, 9, 0, 0, 0).addMinutes(m));
}
// Copenhagen repeats 2:00 to 3:00: 00:00 and 01:00 GMT on 2026-10-25
for (Integer m : new List<Integer>{ -30, 0, 30, 60, 90 }) probe('Sb Round', Datetime.newInstanceGmt(2026, 10, 25, 0, 0, 0).addMinutes(m));
for (String name : new List<String>{ 'Default', 'Sb Open', 'Sb Dawn', 'Sb Gap End' }) {
    Id hours = ids.get(name);
    Datetime pdt = Datetime.newInstanceGmt(2025, 11, 2, 8, 0, 0);
    for (List<Integer> span : new List<List<Integer>>{ new List<Integer>{ 0, 60 }, new List<Integer>{ -60, 0 }, new List<Integer>{ -60, 60 }, new List<Integer>{ 0, 120 }, new List<Integer>{ 60, 120 }, new List<Integer>{ 30, 90 }, new List<Integer>{ -1440, 1440 }, new List<Integer>{ 60, -60 } }) {
        System.debug(name + ' diff ' + span[0] + ' ' + span[1] + ' ' + BusinessHours.diff(hours, pdt.addMinutes(span[0]), pdt.addMinutes(span[1])));
    }
}
