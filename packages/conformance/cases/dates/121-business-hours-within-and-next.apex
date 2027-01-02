// BusinessHours.isWithin and nextStartDate over default, day, night, one-day and inactive hours, at every boundary, over weekends and holidays.
Map<String, Id> ids = new Map<String, Id>();
for (BusinessHours b : [SELECT Id, Name FROM BusinessHours]) ids.put(b.Name, b.Id);
for (BusinessHours b : [SELECT Name, IsActive, IsDefault, TimeZoneSidKey, MondayStartTime, MondayEndTime, SaturdayStartTime, SaturdayEndTime, SundayStartTime, SundayEndTime FROM BusinessHours WHERE Name = 'Default' OR Name LIKE 'Sb %' ORDER BY Name]) System.debug('row ' + b.Name + ' ' + b.IsActive + ' ' + b.IsDefault + ' ' + b.TimeZoneSidKey + ' mon ' + b.MondayStartTime + ' ' + b.MondayEndTime + ' sat ' + b.SaturdayStartTime + ' ' + b.SaturdayEndTime + ' sun ' + b.SundayStartTime + ' ' + b.SundayEndTime);
String g(Datetime d) { return d == null ? 'null' : d.formatGmt('yyyy-MM-dd EEE HH:mm:ss.SSS'); }
void probe(String name, Id hours, List<String> times) {
    for (String t : times) {
        Datetime d = Datetime.valueOfGmt(t.left(19));
        if (t.length() > 19) d = Datetime.newInstance(d.getTime() + Long.valueOf(t.substring(20)));
        String within;
        String next;
        try { within = String.valueOf(BusinessHours.isWithin(hours, d)); } catch (Exception e) { within = e.getTypeName() + ': ' + e.getMessage(); }
        try { next = g(BusinessHours.nextStartDate(hours, d)); } catch (Exception e) { next = e.getTypeName() + ': ' + e.getMessage(); }
        System.debug(name + ' | ' + g(d) + ' | ' + within + ' | ' + next);
    }
}
// Los Angeles, always open (PDT, UTC-7)
probe('Default', ids.get('Default'), new List<String>{ '2025-06-04 00:00:00', '2025-06-07 19:00:00', '2025-06-08 06:59:59 999', '2025-06-08 07:00:00', '2025-06-05 12:00:00', '2025-06-10 20:00:00', '2025-06-04 10:20:30 456' });
// Copenhagen (summer UTC+2), Monday to Friday 9 to 17
List<String> day = new List<String>{ '2025-06-04 06:00:00', '2025-06-04 06:59:00', '2025-06-04 06:59:59', '2025-06-04 06:59:59 999', '2025-06-04 07:00:00', '2025-06-04 07:00:00 001', '2025-06-04 10:20:30 456', '2025-06-04 14:59:00', '2025-06-04 14:59:59 999', '2025-06-04 15:00:00', '2025-06-04 15:00:00 001', '2025-06-04 15:00:30', '2025-06-04 15:00:59 999', '2025-06-04 15:01:00', '2025-06-06 16:00:00', '2025-06-07 10:00:00', '2025-06-08 22:00:00', '2025-06-04 22:00:00', '2025-06-05 08:00:00', '2025-06-04 21:59:59', '2025-06-05 21:59:59', '2025-06-10 09:59:00', '2025-06-10 09:59:59 999', '2025-06-10 10:00:00', '2025-06-10 10:00:00 001', '2025-06-10 10:00:30', '2025-06-10 10:01:00', '2025-06-10 11:00:00', '2025-06-10 11:30:00', '2025-06-10 12:00:00', '2025-06-10 12:00:30', '2025-06-10 12:01:00', '2025-06-10 12:59:00', '2025-06-10 13:00:00', '2025-06-10 13:00:30', '2025-06-10 13:01:00', '2025-06-12 10:00:00', '2024-06-05 10:00:00', '2026-06-05 10:00:00', '2026-06-10 11:00:00' };
probe('Sb Day', ids.get('Sb Day'), day);
probe('Sb Plain', ids.get('Sb Plain'), new List<String>{ '2025-06-04 06:59:59 999', '2025-06-04 07:00:00', '2025-06-04 15:00:00', '2025-06-04 15:01:00', '2025-06-05 08:00:00', '2025-06-10 11:00:00' });
// Los Angeles, every day 1 to 5
probe('Sb Dawn', ids.get('Sb Dawn'), new List<String>{ '2025-06-07 07:59:59 999', '2025-06-07 08:00:00', '2025-06-07 12:00:00', '2025-06-07 12:00:59', '2025-06-07 12:01:00', '2025-06-08 20:00:00', '2025-06-05 09:00:00' });
// Los Angeles, every day 18 to midnight
probe('Sb Evening', ids.get('Sb Evening'), new List<String>{ '2025-06-08 00:59:59 999', '2025-06-08 01:00:00', '2025-06-08 06:59:00', '2025-06-08 06:59:59 999', '2025-06-08 07:00:00', '2025-06-08 07:00:00 001', '2025-06-08 07:00:59', '2025-06-08 07:01:00', '2025-06-07 19:00:00' });
// GMT, Sunday 10 to 12
probe('Sb Sunday', ids.get('Sb Sunday'), new List<String>{ '2025-06-01 09:59:00', '2025-06-01 10:00:00', '2025-06-01 12:00:00', '2025-06-01 12:01:00', '2025-06-02 10:00:00', '2025-06-07 23:59:59' });
// Copenhagen, always open but for holidays
probe('Sb Round', ids.get('Sb Round'), new List<String>{ '2025-06-04 21:59:59 999', '2025-06-04 22:00:00', '2025-06-04 22:00:00 001', '2025-06-04 22:00:30', '2025-06-04 22:01:00', '2025-06-05 12:00:00', '2025-06-05 21:59:59 999', '2025-06-05 22:00:00', '2025-06-10 09:59:59 999', '2025-06-10 10:00:00', '2025-06-10 10:00:30', '2025-06-10 10:01:00', '2025-06-10 11:59:00', '2025-06-10 12:00:00', '2025-06-10 12:00:30', '2025-06-10 12:30:00', '2025-03-29 22:59:00', '2025-03-29 23:00:00', '2025-03-30 12:00:00', '2025-03-30 21:59:00', '2025-03-30 22:00:00' });
probe('Sb Off', ids.get('Sb Off'), new List<String>{ '2025-06-04 10:00:00', '2025-06-07 10:00:00' });
