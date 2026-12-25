@IsTest
private class Tst_UndoneScheduleEdges {
    private static String state() {
        List<String> jobs = new List<String>();
        for (AsyncApexJob j : [SELECT JobType, Status, ApexClass.Name FROM AsyncApexJob WHERE ApexClass.Name IN ('Sb_UndoSched', 'Sb_JobRefusal')]) {
            jobs.add(j.JobType + ' ' + j.Status);
        }
        jobs.sort();
        List<String> crons = new List<String>();
        for (CronTrigger c : [SELECT CronJobDetail.Name FROM CronTrigger WHERE CronJobDetail.Name LIKE 'Sbjx%']) {
            crons.add(c.CronJobDetail.Name);
        }
        return 'limits ' + Limits.getAsyncCalls() + ' ' + Limits.getFutureCalls() + ' jobs ' + jobs + ' crons ' + crons;
    }

    private static String stopped(String seen) {
        try {
            Test.stopTest();
        } catch (Exception e) {
            seen += ' | stopTest threw ' + e.getTypeName() + ' ' + e.getMessage();
        }
        List<String> names = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbja ran%']) names.add(a.Name);
        names.sort();
        List<String> queued = Sb_JobRefusal.ran;
        queued.sort();
        return seen + ' | ran ' + names + ' ' + queued + ' ' + state();
    }

    private static String sched(String tag) {
        try {
            System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched(tag));
            return 'scheduled';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    private static String aborted(Id job) {
        try {
            System.abortJob(job);
            return 'aborted';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    private static Id futureJob() {
        return [SELECT Id FROM AsyncApexJob WHERE JobType = 'Future' AND ApexClass.Name = 'Sb_JobRefusal' LIMIT 1].Id;
    }

    @IsTest
    static void scheduledAndAbortedThenRolledBack() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        String seen = aborted(System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('undone')));
        Database.rollback(sp);
        seen += ' ' + sched('again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void scheduledAndAbortedThenRefused() {
        Test.startTest();
        try {
            insert as system new Sb_Formula__c(Name = 'Sbjx both bad');
        } catch (DmlException e) {
        }
        String seen = sched('again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void scheduledAndAbortedWithoutAnUndo() {
        Test.startTest();
        String seen = aborted(System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('aborted')));
        seen += ' ' + sched('again');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedThenAnotherNameScheduled() {
        Test.startTest();
        String seen = aborted(System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('aborted')));
        System.schedule('Sbjx other', '0 0 1 * * ?', new Sb_UndoSched('other'));
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedAndScheduledTwice() {
        Test.startTest();
        String seen = aborted(System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('first')));
        Id second = System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('second'));
        seen += ' ' + aborted(second);
        seen += ' ' + sched('third');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedAndScheduledThenAborted() {
        Test.startTest();
        String seen = aborted(System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('first')));
        Id second = System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('second'));
        seen += ' ' + aborted(second);
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedScheduledRolledBackAbortedScheduled() {
        Test.startTest();
        Id first = System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched('first'));
        Savepoint sp = Database.setSavepoint();
        String seen = aborted(first) + ' ' + sched('second');
        Database.rollback(sp);
        seen += ' then ' + aborted(first) + ' ' + sched('third');
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedFuture() {
        Test.startTest();
        Sb_JobRefusal.later('aborted future');
        String seen = '';
        try {
            seen = aborted(futureJob());
        } catch (Exception e) {
            seen = e.getTypeName() + ' ' + e.getMessage();
        }
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedFutureThenRolledBack() {
        Test.startTest();
        Sb_JobRefusal.later('aborted future');
        String seen = '';
        Savepoint sp = Database.setSavepoint();
        try {
            seen = aborted(futureJob());
        } catch (Exception e) {
            seen = e.getTypeName() + ' ' + e.getMessage();
        }
        Database.rollback(sp);
        System.assertEquals('', stopped(seen + ' ' + state()));
    }

    @IsTest
    static void abortedFutureInARefusedDml() {
        Test.startTest();
        Sb_JobRefusal.later('aborted future');
        String seen = 'accepted';
        try {
            Sb_UndoSched.toAbort = futureJob();
            insert as system new Sb_Formula__c(Name = 'Sbja abort bad');
        } catch (Exception e) {
            seen = e.getTypeName() + ' ' + e.getMessage().substringBefore('\n\nTrigger');
        }
        System.assertEquals('', stopped(seen + ' ' + state()));
    }
}
