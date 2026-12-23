@IsTest
private class Tst_ScheduleDiagnose {
    public static String log = '';

    public class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {
            log += 'ran;';
            insert new Account(Name = 'sched-diag');
        }
    }

    public class Failing implements Schedulable {
        public void execute(SchedulableContext ctx) {
            log += 'failing ran;';
            try {
                Integer x = 1 / 0;
            } catch (Exception e) {
                insert new Account(Name = 'sched-diag-caught');
            }
        }
    }

    static String report() {
        List<AsyncApexJob> jobs = [SELECT JobType, Status, NumberOfErrors FROM AsyncApexJob];
        List<String> j = new List<String>();
        for (AsyncApexJob a : jobs) j.add(a.JobType + '/' + a.Status + '/' + a.NumberOfErrors);
        CronTrigger[] cts = [SELECT State, TimesTriggered, NextFireTime FROM CronTrigger];
        List<String> c = new List<String>();
        for (CronTrigger t : cts) c.add(t.State + '/' + t.TimesTriggered);
        return 'log=' + log + ' accounts=' + [SELECT COUNT() FROM Account WHERE Name LIKE 'sched-diag%'] + ' jobs=' + j + ' crons=' + c;
    }

    @IsTest
    static void docShaped() {
        Test.startTest();
        System.schedule('Diag doc', '0 0 0 15 3 ? 2042', new Job());
        Test.stopTest();
        System.assertEquals('x', report());
    }

    @IsTest
    static void dlrsShaped() {
        insert new Account(Name = 'pre-existing');
        Test.startTest();
        System.schedule('Diag dlrs', '0 0 2 * * ?', new Failing());
        Test.stopTest();
        System.assertEquals('x', report());
    }

    @IsTest
    static void insideTestWithoutStartStop() {
        System.schedule('Diag plain', '0 0 2 * * ?', new Job());
        System.assertEquals('x', report());
    }
}
