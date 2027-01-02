// Which days each kind of recurring holiday closes, in hours that are otherwise always open (GMT).
Id hours = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Recur'].Id;
for (Holiday o : [SELECT Name, ActivityDate, IsAllDay, IsRecurrence, StartTimeInMinutes, EndTimeInMinutes, RecurrenceType, RecurrenceStartDate, RecurrenceEndDateOnly, RecurrenceInterval, RecurrenceDayOfWeekMask, RecurrenceDayOfMonth, RecurrenceInstance, RecurrenceMonthOfYear FROM Holiday WHERE Name LIKE 'Sb %' ORDER BY Name]) {
    System.debug('row ' + o.Name + ' date ' + o.ActivityDate + ' allday ' + o.IsAllDay + ' recurring ' + o.IsRecurrence + ' min ' + o.StartTimeInMinutes + ' ' + o.EndTimeInMinutes + ' ' + o.RecurrenceType + ' ' + o.RecurrenceStartDate + ' ' + o.RecurrenceEndDateOnly + ' every ' + o.RecurrenceInterval + ' mask ' + o.RecurrenceDayOfWeekMask + ' dom ' + o.RecurrenceDayOfMonth + ' ' + o.RecurrenceInstance + ' ' + o.RecurrenceMonthOfYear);
}
void closed(Integer year) {
    List<String> days = new List<String>();
    for (Date d = Date.newInstance(year, 1, 1); d.year() == year; d = d.addDays(1)) {
        if (!BusinessHours.isWithin(hours, Datetime.newInstanceGmt(d, Time.newInstance(12, 0, 0, 0)))) days.add(d.month() + '/' + d.day());
    }
    List<String> shown = new List<String>();
    for (Integer i = 0; i < days.size(); i++) if (days.size() <= 40 || i < 24 || i >= days.size() - 8) shown.add(days[i]);
    System.debug(year + ' closed ' + days.size() + ': ' + String.join(shown, ' '));
}
for (Integer y = 2030; y <= 2037; y++) closed(y);
// next transaction
Id hours = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Recur'].Id;
void closed(Integer year) {
    List<String> days = new List<String>();
    for (Date d = Date.newInstance(year, 1, 1); d.year() == year; d = d.addDays(1)) {
        if (!BusinessHours.isWithin(hours, Datetime.newInstanceGmt(d, Time.newInstance(12, 0, 0, 0)))) days.add(d.month() + '/' + d.day());
    }
    List<String> shown = new List<String>();
    for (Integer i = 0; i < days.size(); i++) if (days.size() <= 40 || i < 24 || i >= days.size() - 8) shown.add(days[i]);
    System.debug(year + ' closed ' + days.size() + ': ' + String.join(shown, ' '));
}
for (Integer y = 2038; y <= 2045; y++) closed(y);
String g(Datetime d) { return d.formatGmt('yyyy-MM-dd HH:mm'); }
// the other methods over a recurring holiday, and its first and last minute
for (Datetime d : new List<Datetime>{ Datetime.newInstanceGmt(2033, 1, 3, 23, 0, 0), Datetime.newInstanceGmt(2034, 1, 30, 23, 0, 0), Datetime.newInstanceGmt(2042, 11, 12, 23, 0, 0) }) {
    System.debug(g(d) + ' next ' + g(BusinessHours.nextStartDate(hours, d.addHours(2))) + ' add ' + g(BusinessHours.add(hours, d, 7200000L)) + ' diff ' + BusinessHours.diff(hours, d, d.addDays(3)) + ' within ' + BusinessHours.isWithin(hours, d) + BusinessHours.isWithin(hours, d.addHours(1)) + BusinessHours.isWithin(hours, d.addHours(25)));
}
