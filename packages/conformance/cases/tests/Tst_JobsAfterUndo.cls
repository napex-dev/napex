@IsTest
private class Tst_JobsAfterUndo {
    private static String state() {
        List<String> jobs = new List<String>();
        for (AsyncApexJob j : [SELECT JobType, Status FROM AsyncApexJob WHERE ApexClass.Name IN ('Sb_UndoBatch', 'Sb_UndoSched')]) {
            jobs.add(j.JobType + ' ' + j.Status);
        }
        jobs.sort();
        List<String> crons = new List<String>();
        for (CronTrigger c : [SELECT State FROM CronTrigger WHERE CronJobDetail.Name = 'Sbja job']) {
            crons.add(c.State);
        }
        return 'limits ' + Limits.getAsyncCalls() + ' ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls() + ' jobs ' + jobs + ' crons ' + crons;
    }

    private static String ran() {
        List<String> names = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbja ran%']) {
            names.add(a.Name);
        }
        names.sort();
        return 'ran ' + names;
    }

    private static String stopped(String seen) {
        try {
            Test.stopTest();
        } catch (Exception e) {
            seen += ' | stopTest threw ' + e.getTypeName() + ' ' + e.getMessage();
        }
        return seen + ' | ' + ran() + ' ' + state();
    }

    private static void batch(String tag) {
        Database.executeBatch(new Sb_UndoBatch(tag));
    }

    private static String sched(String tag) {
        try {
            System.schedule('Sbja job', '0 0 1 * * ?', new Sb_UndoSched(tag));
            return 'scheduled';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    private static String refused(String name) {
        try {
            insert as system new Sb_Formula__c(Name = name);
            return 'saved';
        } catch (DmlException e) {
            return 'refused ' + e.getDmlType(0);
        }
    }

    private static String partial(String kind) {
        List<Database.SaveResult> results = Database.insert(new List<Sb_Formula__c>{
            new Sb_Formula__c(Name = 'Sbja ' + kind + ' good'),
            new Sb_Formula__c(Name = 'Sbja ' + kind + ' bad')
        }, false, AccessLevel.SYSTEM_MODE);
        String seen = '';
        for (Database.SaveResult r : results) {
            seen += r.isSuccess() ? 'saved ' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage() + ' ';
        }
        return seen;
    }

    @IsTest
    static void keptBatch() {
        Test.startTest();
        batch('kept');
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void keptSchedule() {
        Test.startTest();
        sched('kept');
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void refusedBatch() {
        Test.startTest();
        String seen = refused('Sbja batch bad');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void refusedSchedule() {
        Test.startTest();
        String seen = refused('Sbja sched bad');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void refusedScheduleThenSameName() {
        Test.startTest();
        String seen = refused('Sbja sched bad');
        seen += ' ' + sched('again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void retriedBatch() {
        Test.startTest();
        String seen = partial('batch');
        System.assertEquals('', stopped(seen + state()));
    }

    @IsTest
    static void retriedSchedule() {
        Test.startTest();
        String seen = partial('sched');
        System.assertEquals('', stopped(seen + state()));
    }

    @IsTest
    static void rolledBackBatch() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        batch('rolled back');
        Database.rollback(sp);
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void rolledBackSchedule() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        sched('rolled back');
        Database.rollback(sp);
        System.assertEquals('', stopped(state()));
    }

    @IsTest
    static void rolledBackScheduleThenSameName() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        sched('rolled back');
        Database.rollback(sp);
        String seen = sched('again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }
}
