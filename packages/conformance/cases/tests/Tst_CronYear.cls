@IsTest
private class Tst_CronYear {
    public class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {}
    }

    static String next(String cron) {
        Id id = System.schedule('Tst year ' + cron, cron, new Job());
        CronTrigger ct = [SELECT NextFireTime, State, CronExpression FROM CronTrigger WHERE Id = :id];
        return ct.State + ' ' + ct.CronExpression + ' next=' + (ct.NextFireTime == null ? 'null' : ct.NextFireTime.formatGmt('yyyy-MM-dd HH:mm:ss'));
    }

    @IsTest
    static void year2099() {
        System.assertEquals('x', next('0 0 1 1 1 ? 2099'));
    }

    @IsTest
    static void year2100() {
        System.assertEquals('x', next('0 0 * * * ? 2100'));
    }

    @IsTest
    static void year2042() {
        System.assertEquals('x', next('0 0 0 15 3 ? 2042'));
    }

    @IsTest
    static void pastYear() {
        System.assertEquals('x', next('0 0 0 15 3 ? 2001'));
    }

    @IsTest
    static void yearRange() {
        System.assertEquals('x', next('0 0 1 1 1 ? 2098-2099'));
    }

    @IsTest
    static void yearWildcard() {
        // The coming 1 January at 01:00, shown as such: its year depends on the day the case runs.
        Datetime coming = Datetime.newInstance(Date.today().year(), 1, 1, 1, 0, 0);
        if (coming <= Datetime.now()) coming = Datetime.newInstance(Date.today().year() + 1, 1, 1, 1, 0, 0);
        System.assertEquals('x', next('0 0 1 1 1 ? *').replace(coming.formatGmt('yyyy-MM-dd HH:mm:ss'), '<the coming 1 January 01:00>'));
    }

    @IsTest
    static void yearBeyondHorizonOnly() {
        System.assertEquals('x', next('0 0 12 1 6 ? 2090'));
    }
}
