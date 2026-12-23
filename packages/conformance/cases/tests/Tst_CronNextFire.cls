// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_CronNextFire {
    public class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {}
    }

    // `monthly` adds where in the month the next run is: for a daily or weekday job that depends on the day the case runs.
    static String describeNext(String expr, Boolean monthly) {
        Id jobId = System.schedule('Sb cron ' + expr, expr, new Job());
        CronTrigger ct = [SELECT CronExpression, NextFireTime, PreviousFireTime, State, TimesTriggered FROM CronTrigger WHERE Id = :jobId];
        Datetime next = ct.NextFireTime;
        String tz = UserInfo.getTimeZone().getID();
        return expr + ' state ' + ct.State + ' times ' + ct.TimesTriggered + ' prev ' + ct.PreviousFireTime
            + ' nextIsFuture ' + (next > Datetime.now())
            + ' localHourMin ' + next.format('HH:mm:ss', tz)
            + (monthly ? ' firstOfMonth ' + (next.format('d', tz) == '1') + ' lastOfMonth ' + (next.addDays(1).format('d', tz) == '1') : '')
            + ' withinMonth ' + (next < Datetime.now().addMonths(1).addDays(1));
    }

    @IsTest
    static void monthlyOnTheFirst() {
        Assert.fail(describeNext('0 0 9 1 * ? *', true));
    }

    @IsTest
    static void dailyAtSeven() {
        Assert.fail(describeNext('0 0 7 * * ?', false));
    }

    @IsTest
    static void lastDayOfMonth() {
        Assert.fail(describeNext('0 30 23 L * ?', true));
    }

    @IsTest
    static void weekdaysOnly() {
        String r = describeNext('0 0 12 ? * MON-FRI', false);
        CronTrigger ct = [SELECT NextFireTime FROM CronTrigger WHERE CronJobDetail.Name = 'Sb cron 0 0 12 ? * MON-FRI'];
        Assert.fail(r + ' weekday ' + (ct.NextFireTime.format('EEE', UserInfo.getTimeZone().getID()) != 'Sat' && ct.NextFireTime.format('EEE', UserInfo.getTimeZone().getID()) != 'Sun'));
    }
}
