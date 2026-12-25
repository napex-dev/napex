@IsTest
private class Tst_JobsAfterUndoNext {
    private static String state() {
        List<String> jobs = new List<String>();
        for (AsyncApexJob j : [SELECT JobType, Status, ApexClass.Name FROM AsyncApexJob WHERE ApexClass.Name IN ('Sb_UndoBatch', 'Sb_UndoSched', 'Sb_JobRefusal')]) {
            jobs.add(j.ApexClass.Name + ' ' + j.Status);
        }
        jobs.sort();
        List<String> crons = new List<String>();
        for (CronTrigger c : [SELECT CronJobDetail.Name FROM CronTrigger WHERE CronJobDetail.Name LIKE 'Sbja%']) {
            crons.add(c.CronJobDetail.Name);
        }
        crons.sort();
        return 'limits ' + Limits.getAsyncCalls() + ' ' + Limits.getQueueableJobs() + ' jobs ' + jobs + ' crons ' + crons;
    }

    private static String stopped(String seen) {
        try {
            Test.stopTest();
        } catch (Exception e) {
            seen += ' | stopTest threw ' + e.getTypeName() + ' ' + e.getMessage();
        }
        List<String> names = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbja ran%']) {
            names.add(a.Name);
        }
        names.sort();
        List<String> queued = Sb_JobRefusal.ran;
        queued.sort();
        return seen + ' | ran ' + names + ' ' + queued + ' ' + state();
    }

    private static String sched(String name, String tag) {
        try {
            System.schedule(name, '0 0 1 * * ?', new Sb_UndoSched(tag));
            return 'scheduled';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    private static String partial(List<String> names) {
        List<Sb_Formula__c> rows = new List<Sb_Formula__c>();
        for (String name : names) {
            rows.add(new Sb_Formula__c(Name = name));
        }
        String seen = '';
        for (Database.SaveResult r : Database.insert(rows, false, AccessLevel.SYSTEM_MODE)) {
            seen += r.isSuccess() ? 'saved ' : r.getErrors()[0].getMessage().substringBefore('\n\nTrigger') + ' ';
        }
        return seen;
    }

    @IsTest
    static void rolledBackScheduleThenOtherName() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        sched('Sbja job', 'rolled back');
        Database.rollback(sp);
        String seen = sched('Sbja other', 'other');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void refusedScheduleThenOtherName() {
        Test.startTest();
        try {
            insert as system new Sb_Formula__c(Name = 'Sbja sched bad');
        } catch (DmlException e) {
        }
        String seen = sched('Sbja other', 'other');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void rolledBackScheduleThenBatchAndQueueable() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        sched('Sbja job', 'rolled back');
        Database.rollback(sp);
        Database.executeBatch(new Sb_UndoBatch('after'));
        System.enqueueJob(new Sb_JobRefusal('queueable after'));
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void rolledBackBatchThenBatch() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        Database.executeBatch(new Sb_UndoBatch('rolled back'));
        Database.rollback(sp);
        Database.executeBatch(new Sb_UndoBatch('after'));
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void rolledBackBatchThenSchedule() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        Database.executeBatch(new Sb_UndoBatch('rolled back'));
        Database.rollback(sp);
        String seen = sched('Sbja job', 'after');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void scheduledBeforeTheSavepoint() {
        Test.startTest();
        sched('Sbja job', 'before');
        Savepoint sp = Database.setSavepoint();
        sched('Sbja other', 'rolled back');
        Database.rollback(sp);
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void retriedScheduleOfItsOwnName() {
        Test.startTest();
        String seen = partial(new List<String>{ 'Sbja own good', 'Sbja own bad' });
        System.assertEquals('', stopped(seen + state()));
    }

    @IsTest
    static void retriedRefusedRowScheduledThenSameName() {
        Test.startTest();
        String seen = partial(new List<String>{ 'Sbja plain good', 'Sbja sched bad' });
        String inside = state();
        seen += sched('Sbja job', 'again');
        System.assertEquals('', stopped(inside + ' ' + seen + ' ' + state()));
    }

    @IsTest
    static void retriedScheduleThenSameName() {
        Test.startTest();
        String seen = partial(new List<String>{ 'Sbja sched good', 'Sbja sched bad' });
        seen += sched('Sbja job', 'again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void refusedAfterEarlierBatchAndSchedule() {
        Test.startTest();
        Database.executeBatch(new Sb_UndoBatch('before'));
        sched('Sbja other', 'other before');
        try {
            insert as system new Sb_Formula__c(Name = 'Sbja sched bad');
        } catch (DmlException e) {
        }
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void sameNameInAnotherCase() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        sched('Sbja job', 'rolled back');
        Database.rollback(sp);
        String seen = sched('SBJA JOB', 'again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void droppedBeforeStartTestThenSameName() {
        Savepoint sp = Database.setSavepoint();
        sched('Sbja job', 'rolled back');
        Database.rollback(sp);
        Test.startTest();
        String seen = sched('Sbja job', 'again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedAfterTheSavepoint() {
        Test.startTest();
        Id id = System.schedule('Sbja job', '0 0 1 * * ?', new Sb_UndoSched('aborted'));
        Savepoint sp = Database.setSavepoint();
        System.abortJob(id);
        Database.rollback(sp);
        System.assertEquals('', stopped(state()));
    }

    private static void refuseAnAbort(Id job) {
        Sb_UndoSched.toAbort = job;
        try {
            insert as system new Sb_Formula__c(Name = 'Sbja abort bad');
        } catch (DmlException e) {
        }
    }

    @IsTest
    static void abortedAfterTheSavepointThenSameName() {
        Test.startTest();
        Id id = System.schedule('Sbja job', '0 0 1 * * ?', new Sb_UndoSched('aborted'));
        Savepoint sp = Database.setSavepoint();
        System.abortJob(id);
        Database.rollback(sp);
        String seen = sched('Sbja job', 'again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedBatchAfterTheSavepoint() {
        Test.startTest();
        Id id = Database.executeBatch(new Sb_UndoBatch('aborted'));
        Savepoint sp = Database.setSavepoint();
        System.abortJob(id);
        Database.rollback(sp);
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void abortedQueueableAfterTheSavepoint() {
        Test.startTest();
        Id id = System.enqueueJob(new Sb_JobRefusal('aborted queueable'));
        Savepoint sp = Database.setSavepoint();
        System.abortJob(id);
        Database.rollback(sp);
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void abortedInARefusedDml() {
        Test.startTest();
        refuseAnAbort(System.schedule('Sbja job', '0 0 1 * * ?', new Sb_UndoSched('aborted')));
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void abortedBatchInARefusedDml() {
        Test.startTest();
        refuseAnAbort(Database.executeBatch(new Sb_UndoBatch('aborted')));
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void abortedQueueableInARefusedDml() {
        Test.startTest();
        refuseAnAbort(System.enqueueJob(new Sb_JobRefusal('aborted queueable')));
        System.assertEquals('', stopped(state()));
    }
}
