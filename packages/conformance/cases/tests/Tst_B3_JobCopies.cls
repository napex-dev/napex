@IsTest
private class Tst_B3_JobCopies {
    static List<String> log = new List<String>();

    class DateJob implements Queueable {
        Date d; Datetime dt; Time t;
        DateJob(Date d, Datetime dt, Time t) { this.d = d; this.dt = dt; this.t = t; }
        public void execute(QueueableContext ctx) { log.add('queueable ' + d + ' ' + dt.formatGmt('yyyy-MM-dd HH:mm') + ' ' + t); }
    }

    class SchedJob implements Schedulable {
        Date d;
        SchedJob(Date d) { this.d = d; }
        public void execute(SchedulableContext c) {}
    }

    @IsTest
    static void queueableHoldingDates() {
        Test.startTest();
        System.enqueueJob(new DateJob(Date.newInstance(2030, 5, 6), Datetime.newInstanceGmt(2030, 5, 6, 7, 8, 9), Time.newInstance(1, 2, 3, 4)));
        Test.stopTest();
        System.assertEquals('queueable 2030-05-06 00:00:00 2030-05-06 07:08 01:02:03.004Z', String.join(log, '|'));
    }

    @IsTest
    static void batchHoldingDates() {
        insert new Account(Name = 'a');
        Test.startTest();
        Database.executeBatch(new Tst_B3_Batch(Date.newInstance(2030, 5, 6), Datetime.newInstanceGmt(2030, 5, 6, 7, 8, 9)));
        Test.stopTest();
        System.assertEquals('batch 2030-05-06 00:00:00 2030-05-06', String.join(Tst_B3_Batch.log, '|'));
    }

    @IsTest
    static void schedulableHoldingDate() {
        Test.startTest();
        Id jid = System.schedule('Tst B3 copy', '0 0 1 * * ?', new SchedJob(Date.newInstance(2030, 5, 6)));
        Test.stopTest();
        System.assertNotEquals(null, jid);
    }
}
