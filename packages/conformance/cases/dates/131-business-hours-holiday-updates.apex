// A linked Holiday updated in the transaction: whether the calculation follows and what the row reads afterwards.
String line(Holiday o) {
    return o.Name + ' date ' + o.ActivityDate + ' allday ' + o.IsAllDay + ' min ' + o.StartTimeInMinutes + ' ' + o.EndTimeInMinutes + ' ' + o.RecurrenceType + ' ' + (o.IsRecurrence && !o.IsAllDay ? 'timed' : '' + o.RecurrenceStartDate) + ' to ' + o.RecurrenceEndDateOnly + ' every ' + o.RecurrenceInterval + ' mask ' + o.RecurrenceDayOfWeekMask + ' dom ' + o.RecurrenceDayOfMonth + ' ' + o.RecurrenceInstance + ' ' + o.RecurrenceMonthOfYear;
}
Map<String, Id> ids = new Map<String, Id>();
for (BusinessHours b : [SELECT Id, Name FROM BusinessHours]) ids.put(b.Name, b.Id);
String open(String hours, Datetime first, Integer count) {
    List<String> out = new List<String>();
    for (Integer i = 0; i < count; i++) out.add(String.valueOf(BusinessHours.diff(ids.get(hours), first.addDays(i), first.addDays(i + 1)) / 60000));
    return String.join(out, ' ');
}
String closed(String hours, Date first, Date last) {
    List<String> days = new List<String>();
    for (Date d = first; d <= last; d = d.addDays(1)) {
        if (!BusinessHours.isWithin(ids.get(hours), Datetime.newInstanceGmt(d, Time.newInstance(11, 0, 0, 0)))) days.add(d.month() + '/' + d.day());
    }
    return days.size() + ': ' + String.join(days, ' ');
}
void attempt(String label, String name, Holiday change, String hours, Date first, Date last) {
    Savepoint sp = Database.setSavepoint();
    try {
        change.Id = [SELECT Id FROM Holiday WHERE Name = :name].Id;
        update change;
        System.debug(label + ' row ' + line([SELECT Name, ActivityDate, IsAllDay, IsRecurrence, StartTimeInMinutes, EndTimeInMinutes, RecurrenceType, RecurrenceStartDate, RecurrenceEndDateOnly, RecurrenceInterval, RecurrenceDayOfWeekMask, RecurrenceDayOfMonth, RecurrenceInstance, RecurrenceMonthOfYear FROM Holiday WHERE Id = :change.Id]));
    } catch (Exception e) {
        System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('0C0[a-zA-Z0-9]{12,15}', '<holiday>'));
    }
    if (hours == 'Sb Day') System.debug(label + ' open 06-05 ' + open(hours, Datetime.newInstanceGmt(2025, 6, 4, 22, 0, 0), 1) + ' 06-10 ' + open(hours, Datetime.newInstanceGmt(2025, 6, 9, 22, 0, 0), 1));
    else System.debug(label + ' closed ' + closed(hours, first, last) + (hours == 'Sbh Open' && first.year() == 2061 ? ' open ' + open(hours, Datetime.newInstanceGmt(2061, 1, 3, 0, 0, 0), 5) : ''));
    Database.rollback(sp);
}
Date none;
System.debug('before open 06-05 ' + open('Sb Day', Datetime.newInstanceGmt(2025, 6, 4, 22, 0, 0), 1) + ' 06-10 ' + open('Sb Day', Datetime.newInstanceGmt(2025, 6, 9, 22, 0, 0), 1));
attempt('later minutes', 'Sb Part', new Holiday(StartTimeInMinutes = 600, EndTimeInMinutes = 660), 'Sb Day', none, none);
attempt('end only', 'Sb Part', new Holiday(EndTimeInMinutes = 960), 'Sb Day', none, none);
attempt('end before start', 'Sb Part', new Holiday(EndTimeInMinutes = 600), 'Sb Day', none, none);
attempt('ends at midnight', 'Sb Part', new Holiday(EndTimeInMinutes = 0), 'Sb Day', none, none);
attempt('ends at 1440', 'Sb Part', new Holiday(EndTimeInMinutes = 1440), 'Sb Day', none, none);
attempt('all day on', 'Sb Part', new Holiday(IsAllDay = true), 'Sb Day', none, none);
attempt('all day on with minutes', 'Sb Part', new Holiday(IsAllDay = true, StartTimeInMinutes = 600, EndTimeInMinutes = 660), 'Sb Day', none, none);
attempt('all day off', 'Sb Full', new Holiday(IsAllDay = false), 'Sb Day', none, none);
attempt('all day off with minutes', 'Sb Full', new Holiday(IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 660), 'Sb Day', none, none);
attempt('timed as it was', 'Sbh Timed', new Holiday(Description = 'x'), 'Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10));
attempt('timed minutes', 'Sbh Timed', new Holiday(StartTimeInMinutes = 780, EndTimeInMinutes = 960), 'Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10));
attempt('timed all day', 'Sbh Timed', new Holiday(IsAllDay = true), 'Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10));
attempt('later end date', 'Sbh Timed', new Holiday(RecurrenceEndDateOnly = Date.newInstance(2061, 1, 8)), 'Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10));
attempt('no end date', 'Sbh Timed', new Holiday(RecurrenceEndDateOnly = null), 'Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10));
attempt('interval', 'Sbh Timed', new Holiday(RecurrenceInterval = 2), 'Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10));
attempt('later start date', 'Sbh Timed', new Holiday(RecurrenceStartDate = Date.newInstance(2061, 1, 4)), 'Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10));
attempt('weekly day', 'Sb Weekly', new Holiday(RecurrenceDayOfWeekMask = 8), 'Sb Recur', Date.newInstance(2033, 1, 1), Date.newInstance(2033, 1, 31));
attempt('weekly interval', 'Sb Weekly', new Holiday(RecurrenceInterval = 3), 'Sb Recur', Date.newInstance(2033, 1, 1), Date.newInstance(2033, 1, 31));
attempt('weekly start', 'Sb Weekly', new Holiday(RecurrenceStartDate = Date.newInstance(2033, 1, 10)), 'Sb Recur', Date.newInstance(2033, 1, 1), Date.newInstance(2033, 1, 31));
attempt('monthly day', 'Sb Monthly', new Holiday(RecurrenceDayOfMonth = 15), 'Sb Recur', Date.newInstance(2034, 1, 1), Date.newInstance(2034, 7, 31));
attempt('monthly nth instance', 'Sb Monthly Nth', new Holiday(RecurrenceInstance = 'First'), 'Sb Recur', Date.newInstance(2035, 1, 1), Date.newInstance(2035, 7, 31));
attempt('type', 'Sb Weekly', new Holiday(RecurrenceType = 'RecursDaily', RecurrenceInterval = 7), 'Sb Recur', Date.newInstance(2033, 1, 1), Date.newInstance(2033, 1, 31));
attempt('no longer recurring', 'Sb Weekly', new Holiday(IsRecurrence = false, ActivityDate = Date.newInstance(2033, 1, 12)), 'Sb Recur', Date.newInstance(2033, 1, 1), Date.newInstance(2033, 1, 31));
System.debug('after rollback ' + open('Sb Day', Datetime.newInstanceGmt(2025, 6, 9, 22, 0, 0), 1) + ' ' + closed('Sbh Open', Date.newInstance(2061, 1, 1), Date.newInstance(2061, 1, 10)));
