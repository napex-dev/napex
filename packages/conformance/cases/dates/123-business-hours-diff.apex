// BusinessHours.diff: across nights, weekends and holidays, at the boundaries, with an end before the start and with seconds and milliseconds.
Map<String, Id> ids = new Map<String, Id>();
for (BusinessHours b : [SELECT Id, Name FROM BusinessHours]) ids.put(b.Name, b.Id);
String g(Datetime d) { return d.formatGmt('yyyy-MM-dd HH:mm:ss.SSS'); }
Datetime at(String t) {
    Datetime d = Datetime.valueOfGmt(t.left(19));
    return t.length() > 19 ? Datetime.newInstance(d.getTime() + Long.valueOf(t.substring(20))) : d;
}
void probe(String name, String s, String e) {
    Id hours = ids.get(name);
    String there;
    String back;
    try { there = String.valueOf(BusinessHours.diff(hours, at(s), at(e))); } catch (Exception x) { there = x.getTypeName() + ': ' + x.getMessage(); }
    try { back = String.valueOf(BusinessHours.diff(hours, at(e), at(s))); } catch (Exception x) { back = x.getTypeName() + ': ' + x.getMessage(); }
    System.debug(name + ' | ' + g(at(s)) + ' > ' + g(at(e)) + ' | ' + there + ' | back ' + back);
}
String inside = '2025-06-04 10:00:00';
for (String e : new List<String>{ '2025-06-04 10:00:00', '2025-06-04 10:00:00 001', '2025-06-04 10:00:00 999', '2025-06-04 10:00:01', '2025-06-04 10:00:59 999', '2025-06-04 10:01:00', '2025-06-04 10:01:30', '2025-06-04 11:00:00 500' }) probe('Sb Plain', inside, e);
for (String s : new List<String>{ '2025-06-04 10:00:00 500', '2025-06-04 10:00:30', '2025-06-04 10:00:59 999' }) {
    probe('Sb Plain', s, '2025-06-04 10:01:00');
    probe('Sb Plain', s, '2025-06-04 10:01:30');
    probe('Sb Plain', s, '2025-06-04 11:00:00');
}
probe('Sb Plain', '2025-06-04 05:00:00', '2025-06-04 06:00:00');
probe('Sb Plain', '2025-06-04 05:00:00', '2025-06-04 07:00:00');
probe('Sb Plain', '2025-06-04 06:59:30', '2025-06-04 07:00:30');
probe('Sb Plain', '2025-06-04 14:59:30', '2025-06-04 15:00:30');
probe('Sb Plain', '2025-06-04 07:00:00', '2025-06-04 15:00:00');
probe('Sb Plain', '2025-06-04 00:00:00', '2025-06-05 00:00:00');
probe('Sb Plain', '2025-06-06 14:00:00', '2025-06-09 08:00:00');
probe('Sb Plain', '2025-06-07 00:00:00', '2025-06-08 23:00:00');
probe('Sb Plain', '2025-06-02 00:00:00', '2025-06-16 00:00:00');
probe('Sb Day', '2025-06-04 00:00:00', '2025-06-07 00:00:00');
probe('Sb Day', '2025-06-10 00:00:00', '2025-06-11 00:00:00');
probe('Sb Day', '2025-06-10 11:00:00', '2025-06-10 12:00:00');
probe('Sb Day', '2025-06-10 09:00:00', '2025-06-10 14:00:00');
probe('Sb Day', '2025-06-02 00:00:00', '2025-06-16 00:00:00');
probe('Sb Round', '2025-06-04 00:00:00', '2025-06-07 00:00:00');
probe('Sb Round', '2025-06-10 00:00:00', '2025-06-11 00:00:00');
probe('Sb Round', '2025-06-10 09:59:30', '2025-06-10 12:00:30');
probe('Sb Round', '2025-06-10 10:30:00', '2025-06-10 11:00:00');
probe('Default', '2025-06-07 10:00:00', '2025-06-09 10:00:00');
probe('Default', '2025-06-04 10:00:00 500', '2025-06-04 10:01:00 499');
probe('Default', '2025-06-04 10:00:30', '2025-06-04 10:01:29');
probe('Sb Dawn', '2025-06-07 00:00:00', '2025-06-09 00:00:00');
probe('Sb Evening', '2025-06-06 00:00:00', '2025-06-09 00:00:00');
probe('Sb Evening', '2025-06-08 06:00:00', '2025-06-08 08:00:00');
probe('Sb Sunday', '2025-06-01 00:00:00', '2025-06-16 00:00:00');
probe('Sb Sunday', '2025-06-02 00:00:00', '2025-06-07 00:00:00');
probe('Sb Off', '2025-06-04 07:00:00', '2025-06-04 09:00:00');
