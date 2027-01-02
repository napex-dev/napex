// BusinessHours.add and addGmt: intervals of zero, less than a minute, negative and long, from inside and outside business hours.
Map<String, Id> ids = new Map<String, Id>();
for (BusinessHours b : [SELECT Id, Name FROM BusinessHours]) ids.put(b.Name, b.Id);
String g(Datetime d) { return d == null ? 'null' : d.formatGmt('yyyy-MM-dd EEE HH:mm:ss.SSS'); }
Datetime at(String t) {
    Datetime d = Datetime.valueOfGmt(t.left(19));
    return t.length() > 19 ? Datetime.newInstance(d.getTime() + Long.valueOf(t.substring(20))) : d;
}
void probe(String name, List<String> starts, List<Long> intervals) {
    Id hours = ids.get(name);
    for (String s : starts) {
        for (Long ms : intervals) {
            String a;
            String z;
            try { a = g(BusinessHours.add(hours, at(s), ms)); } catch (Exception e) { a = e.getTypeName() + ': ' + e.getMessage(); }
            try { z = g(BusinessHours.addGmt(hours, at(s), ms)); } catch (Exception e) { z = e.getTypeName() + ': ' + e.getMessage(); }
            System.debug(name + ' | ' + g(at(s)) + ' + ' + ms + ' | ' + a + (z == a ? ' | same' : ' | gmt ' + z));
        }
    }
}
Long h = 3600000L;
List<Long> small = new List<Long>{ 0L, 1L, 999L, 59999L, 60000L, 60001L, 90000L, 119999L, -1L, -59999L, -60000L, -90000L };
List<Long> big = new List<Long>{ h, 8 * h, 9 * h, 40 * h, 100 * h, -h, -8 * h, -9 * h, -40 * h };
// inside, with seconds and milliseconds; before opening; at opening; at closing; after closing
List<String> day = new List<String>{ '2025-06-04 10:20:30 456', '2025-06-04 05:00:00', '2025-06-04 07:00:00', '2025-06-04 15:00:00', '2025-06-04 15:00:30', '2025-06-04 18:20:30 456' };
probe('Sb Plain', day, small);
probe('Sb Plain', day, big);
// weekend, full holiday, partial holidays
probe('Sb Plain', new List<String>{ '2025-06-07 10:00:00' }, new List<Long>{ 0L, h, -h });
probe('Sb Day', new List<String>{ '2025-06-04 14:00:00', '2025-06-05 08:00:00', '2025-06-06 07:00:00', '2025-06-10 09:00:00', '2025-06-10 11:00:00', '2025-06-10 14:00:00' }, new List<Long>{ 0L, h, 2 * h, 8 * h, -h, -2 * h, -8 * h });
probe('Sb Round', new List<String>{ '2025-06-04 20:00:00', '2025-06-05 08:00:00', '2025-06-10 09:00:00', '2025-06-10 11:00:00', '2025-06-10 13:00:00' }, new List<Long>{ 0L, h, 2 * h, 3 * h, 24 * h, -h, -2 * h, -3 * h, -24 * h });
probe('Default', new List<String>{ '2025-06-04 10:20:30 456', '2025-06-07 10:00:00' }, new List<Long>{ 0L, 1L, 60000L, 90000L, h, 48 * h, -h, -60000L });
probe('Sb Dawn', new List<String>{ '2025-06-07 11:00:00', '2025-06-07 20:00:00' }, new List<Long>{ 0L, h, 4 * h, 5 * h, 28 * h, -h, -5 * h });
probe('Sb Evening', new List<String>{ '2025-06-08 06:00:00', '2025-06-08 07:00:00', '2025-06-08 12:00:00' }, new List<Long>{ 0L, h, 2 * h, 13 * h, -h, -2 * h });
probe('Sb Sunday', new List<String>{ '2025-06-01 11:00:00', '2025-06-04 10:00:00' }, new List<Long>{ 0L, h, 2 * h, 3 * h, -h, -3 * h });
probe('Sb Off', new List<String>{ '2025-06-04 10:00:00' }, new List<Long>{ 0L, h });
