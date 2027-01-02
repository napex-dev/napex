// More kinds of recurring holiday: the weeks of a month, week intervals, a weekend, a time of day, starts that are no occurrence and no end date.
String line(Holiday o) {
    return o.Name + ' date ' + o.ActivityDate + ' allday ' + o.IsAllDay + ' min ' + o.StartTimeInMinutes + ' ' + o.EndTimeInMinutes + ' ' + o.RecurrenceType + ' ' + (o.IsRecurrence && !o.IsAllDay ? 'timed' : '' + o.RecurrenceStartDate) + ' to ' + o.RecurrenceEndDateOnly + ' every ' + o.RecurrenceInterval + ' mask ' + o.RecurrenceDayOfWeekMask + ' dom ' + o.RecurrenceDayOfMonth + ' ' + o.RecurrenceInstance + ' ' + o.RecurrenceMonthOfYear;
}
for (Holiday o : [SELECT Name, ActivityDate, IsAllDay, IsRecurrence, StartTimeInMinutes, EndTimeInMinutes, RecurrenceType, RecurrenceStartDate, RecurrenceEndDateOnly, RecurrenceInterval, RecurrenceDayOfWeekMask, RecurrenceDayOfMonth, RecurrenceInstance, RecurrenceMonthOfYear FROM Holiday WHERE Name LIKE 'Sbh %' ORDER BY Name]) System.debug('row ' + line(o));
Id hours = [SELECT Id FROM BusinessHours WHERE Name = 'Sbh Open'].Id;
void closed(Integer year) {
    List<String> days = new List<String>();
    for (Date d = Date.newInstance(year, 1, 1); d.year() == year; d = d.addDays(1)) {
        if (!BusinessHours.isWithin(hours, Datetime.newInstanceGmt(d, Time.newInstance(12, 30, 0, 0)))) days.add(d.month() + '/' + d.day());
    }
    List<String> shown = new List<String>();
    for (Integer i = 0; i < days.size(); i++) if (days.size() <= 40 || i < 24 || i >= days.size() - 8) shown.add(days[i]);
    System.debug(year + ' closed ' + days.size() + ': ' + String.join(shown, ' '));
}
closed(2050);
closed(2051);
closed(2052);
closed(2053);
closed(2054);
closed(2055);
closed(2056);
// next transaction
Id hours = [SELECT Id FROM BusinessHours WHERE Name = 'Sbh Open'].Id;
void closed(Integer year) {
    List<String> days = new List<String>();
    for (Date d = Date.newInstance(year, 1, 1); d.year() == year; d = d.addDays(1)) {
        if (!BusinessHours.isWithin(hours, Datetime.newInstanceGmt(d, Time.newInstance(12, 30, 0, 0)))) days.add(d.month() + '/' + d.day());
    }
    List<String> shown = new List<String>();
    for (Integer i = 0; i < days.size(); i++) if (days.size() <= 40 || i < 24 || i >= days.size() - 8) shown.add(days[i]);
    System.debug(year + ' closed ' + days.size() + ': ' + String.join(shown, ' '));
}
closed(2057);
closed(2058);
closed(2059);
closed(2060);
closed(2061);
closed(2062);
closed(2063);
// next transaction
Id hours = [SELECT Id FROM BusinessHours WHERE Name = 'Sbh Open'].Id;
void closed(Integer year) {
    List<String> days = new List<String>();
    for (Date d = Date.newInstance(year, 1, 1); d.year() == year; d = d.addDays(1)) {
        if (!BusinessHours.isWithin(hours, Datetime.newInstanceGmt(d, Time.newInstance(12, 30, 0, 0)))) days.add(d.month() + '/' + d.day());
    }
    List<String> shown = new List<String>();
    for (Integer i = 0; i < days.size(); i++) if (days.size() <= 40 || i < 24 || i >= days.size() - 8) shown.add(days[i]);
    System.debug(year + ' closed ' + days.size() + ': ' + String.join(shown, ' '));
}
closed(2064);
closed(2065);
closed(2067);
closed(2068);
closed(2069);
closed(2070);
closed(2072);
closed(2073);
// next transaction
Id hours = [SELECT Id FROM BusinessHours WHERE Name = 'Sbh Open'].Id;
void closed(Integer year) {
    List<String> days = new List<String>();
    for (Date d = Date.newInstance(year, 1, 1); d.year() == year; d = d.addDays(1)) {
        if (!BusinessHours.isWithin(hours, Datetime.newInstanceGmt(d, Time.newInstance(12, 30, 0, 0)))) days.add(d.month() + '/' + d.day());
    }
    List<String> shown = new List<String>();
    for (Integer i = 0; i < days.size(); i++) if (days.size() <= 40 || i < 24 || i >= days.size() - 8) shown.add(days[i]);
    System.debug(year + ' closed ' + days.size() + ': ' + String.join(shown, ' '));
}
closed(2079);
closed(2080);
closed(2081);
closed(2150);
closed(2400);
// next transaction
Id hours = [SELECT Id FROM BusinessHours WHERE Name = 'Sbh Open'].Id;
String g(Datetime d) { return d == null ? 'null' : d.formatGmt('yyyy-MM-dd HH:mm:ss'); }
// the daily holiday from 10 to 12, its first day to its last
for (String t : new List<String>{ '2061-01-02 11:00:00', '2061-01-03 09:59:00', '2061-01-03 10:00:00', '2061-01-03 11:59:00', '2061-01-03 12:00:00', '2061-01-03 12:01:00', '2061-01-05 11:00:00', '2061-01-06 11:00:00' }) {
    Datetime d = Datetime.valueOfGmt(t);
    System.debug(t + ' within ' + BusinessHours.isWithin(hours, d) + ' next ' + g(BusinessHours.nextStartDate(hours, d)) + ' add ' + g(BusinessHours.add(hours, d, 3600000L)));
}
System.debug('diff of five days ' + BusinessHours.diff(hours, Datetime.newInstanceGmt(2061, 1, 2), Datetime.newInstanceGmt(2061, 1, 7)));
