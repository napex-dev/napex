// What a Holiday inserted by Apex reads back when its start date is no occurrence, and at the edges of its time of day.
String line(Holiday o) {
    return o.Name + ' date ' + o.ActivityDate + ' allday ' + o.IsAllDay + ' min ' + o.StartTimeInMinutes + ' ' + o.EndTimeInMinutes + ' ' + o.RecurrenceType + ' ' + o.RecurrenceStartDate + ' to ' + o.RecurrenceEndDateOnly + ' every ' + o.RecurrenceInterval + ' mask ' + o.RecurrenceDayOfWeekMask + ' dom ' + o.RecurrenceDayOfMonth + ' ' + o.RecurrenceInstance + ' ' + o.RecurrenceMonthOfYear;
}
void attempt(String label, Holiday h) {
    Savepoint sp = Database.setSavepoint();
    try {
        h.Name = 'Sbh Dml';
        insert h;
        System.debug(label + ' = ' + line([SELECT Name, ActivityDate, IsAllDay, IsRecurrence, StartTimeInMinutes, EndTimeInMinutes, RecurrenceType, RecurrenceStartDate, RecurrenceEndDateOnly, RecurrenceInterval, RecurrenceDayOfWeekMask, RecurrenceDayOfMonth, RecurrenceInstance, RecurrenceMonthOfYear FROM Holiday WHERE Id = :h.Id]));
    } catch (Exception e) {
        System.debug(label + ' = ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('0C0[a-zA-Z0-9]{12,15}', '<holiday>'));
    }
    Database.rollback(sp);
}
Holiday rec(String type, Date start, Date finish) {
    return new Holiday(IsRecurrence = true, RecurrenceType = type, RecurrenceStartDate = start, RecurrenceEndDateOnly = finish);
}
{
    Holiday h = rec('RecursWeekly', Date.newInstance(2057, 1, 3), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfWeekMask = 2;
    h.RecurrenceInterval = 2;
    attempt('weekly Monday from a Wednesday', h);
}
{
    Holiday h = rec('RecursMonthly', Date.newInstance(2063, 1, 15), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfMonth = 10;
    h.RecurrenceInterval = 2;
    attempt('monthly day 10 from the 15th', h);
}
{
    Holiday h = rec('RecursMonthly', Date.newInstance(2063, 2, 1), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfMonth = 31;
    h.RecurrenceInterval = 1;
    attempt('monthly day 31 from February', h);
}
{
    Holiday h = rec('RecursMonthlyNth', Date.newInstance(2051, 1, 25), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfWeekMask = 8;
    h.RecurrenceInstance = 'Third';
    h.RecurrenceInterval = 2;
    attempt('third Wednesday after it', h);
}
{
    Holiday h = rec('RecursYearly', Date.newInstance(2064, 6, 15), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfMonth = 1;
    h.RecurrenceMonthOfYear = 'March';
    attempt('yearly March after it', h);
}
{
    Holiday h = rec('RecursYearly', Date.newInstance(2069, 1, 1), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfMonth = 29;
    h.RecurrenceMonthOfYear = 'February';
    attempt('yearly February 29 from a common year', h);
}
{
    Holiday h = rec('RecursYearlyNth', Date.newInstance(2053, 6, 1), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfWeekMask = 32;
    h.RecurrenceInstance = 'Third';
    h.RecurrenceMonthOfYear = 'April';
    attempt('yearly Nth after it', h);
}
{
    Holiday h = rec('RecursEveryWeekday', Date.newInstance(2060, 1, 3), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfWeekMask = 62;
    attempt('every weekday from a Saturday', h);
}
{
    Holiday h = rec('RecursEveryWeekday', Date.newInstance(2060, 1, 1), Date.newInstance(2070, 12, 31));
    h.RecurrenceDayOfWeekMask = 65;
    attempt('weekend days', h);
}
{
    Holiday h = rec('RecursYearly', Date.newInstance(2080, 1, 1), null);
    h.RecurrenceDayOfMonth = 25;
    h.RecurrenceMonthOfYear = 'December';
    attempt('no end date', h);
}
{
    Holiday h = rec('RecursYearly', Date.newInstance(2064, 6, 15), Date.newInstance(2064, 12, 31));
    h.RecurrenceDayOfMonth = 1;
    h.RecurrenceMonthOfYear = 'March';
    attempt('no occurrence before the end', h);
}
{
    Holiday h = rec('RecursDaily', Date.newInstance(2061, 1, 3), Date.newInstance(2070, 12, 31));
    h.ActivityDate = Date.newInstance(2061, 1, 1);
    h.RecurrenceInterval = 1;
    attempt('activity date beside the start', h);
}
for (List<Integer> m : new List<List<Integer>>{ new List<Integer>{ 1080, 0 }, new List<Integer>{ 1080, 1440 }, new List<Integer>{ 1080, 1439 }, new List<Integer>{ 0, 0 }, new List<Integer>{ 600, 600 }, new List<Integer>{ 720, 600 }, new List<Integer>{ 600, null }, new List<Integer>{ null, 600 } }) {
    attempt('partial ' + m[0] + ' ' + m[1], new Holiday(ActivityDate = Date.newInstance(2062, 3, 1), IsAllDay = false, StartTimeInMinutes = m[0], EndTimeInMinutes = m[1]));
}
attempt('all day with minutes', new Holiday(ActivityDate = Date.newInstance(2062, 3, 1), IsAllDay = true, StartTimeInMinutes = 600, EndTimeInMinutes = 720));
attempt('minutes and no IsAllDay', new Holiday(ActivityDate = Date.newInstance(2062, 3, 1), StartTimeInMinutes = 600, EndTimeInMinutes = 720));
