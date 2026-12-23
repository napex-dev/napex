@IsTest
private class Tst_ScheduledJobRow {
    public class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {}
    }

    static String row(Id cron) {
        List<AsyncApexJob> rows = [SELECT Id, JobType, Status, NumberOfErrors, CronTriggerId, ApexClass.Name, ApexClassId, CronTrigger.CronJobDetail.Name, CronTrigger.CronExpression, MethodName, JobItemsProcessed, TotalJobItems FROM AsyncApexJob WHERE CronTriggerId = :cron];
        if (rows.isEmpty()) return 'no row';
        AsyncApexJob a = rows[0];
        return rows.size() + ' ' + String.valueOf(a.Id).left(3) + ' ' + a.JobType + ' ' + a.Status + ' errors=' + a.NumberOfErrors + ' cron=' + (a.CronTriggerId == cron) + ' class=' + a.ApexClass.Name + ' name=' + a.CronTrigger.CronJobDetail.Name + ' expr=' + a.CronTrigger.CronExpression + ' method=' + a.MethodName + ' items=' + a.JobItemsProcessed + '/' + a.TotalJobItems;
    }

    @IsTest
    static void afterSchedule() {
        Id cron = System.schedule('Tst row one', '0 0 2 * * ?', new Job());
        System.assertEquals('x', row(cron));
    }

    @IsTest
    static void afterAbort() {
        Id cron = System.schedule('Tst row two', '0 0 2 * * ?', new Job());
        System.abortJob(cron);
        System.assertEquals('x', row(cron));
    }

    @IsTest
    static void nameFreeAfterAbort() {
        Id cron = System.schedule('Tst row three', '0 0 2 * * ?', new Job());
        System.abortJob(cron);
        Id again = System.schedule('Tst row three', '0 0 3 * * ?', new Job());
        System.assertEquals('x', (again != cron) + ' ' + row(again));
    }

    @IsTest
    static void allScheduledQuery() {
        Integer before = [SELECT COUNT() FROM AsyncApexJob WHERE JobType = 'ScheduledApex' AND Status != 'Aborted'];
        Id one = System.schedule('Tst row four', '0 0 2 * * ?', new Job());
        Id two = System.schedule('Tst row five', '0 0 2 * * ?', new Job());
        System.abortJob(two);
        Integer after = [SELECT COUNT() FROM AsyncApexJob WHERE JobType = 'ScheduledApex' AND Status != 'Aborted'];
        System.assertEquals('x', '' + (after - before));
    }
}
