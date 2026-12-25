@IsTest
private class Tst_UndoneSignature {
    private static String ran() {
        List<String> ran = Sb_SigJob.ran;
        ran.sort();
        return String.join(ran, ', ');
    }

    @IsTest
    static void afterARefusedDml() {
        String seen = '';
        Test.startTest();
        try {
            insert as system new Account(Name = 'Sbdsigrefused bad');
        } catch (DmlException e) {
            seen = e.getDmlType(0).name() + ' ' + Limits.getQueueableJobs();
        }
        String again = Sb_SigJob.enqueue('Sbdsigrefused', 'again');
        Test.stopTest();
        Assert.fail(seen + ' | ' + again + ' | ran [' + ran() + ']');
    }

    @IsTest
    static void afterARefusedDmlForOneFromBefore() {
        Test.startTest();
        String first = Sb_SigJob.enqueue('Sbdsigearlier', 'first');
        try {
            insert as system new Account(Name = 'Sbdsiglater bad');
        } catch (DmlException e) {
            first += ' | refused';
        }
        String again = Sb_SigJob.enqueue('Sbdsigearlier', 'again');
        Test.stopTest();
        Assert.fail(first + ' | ' + again + ' | ran [' + ran() + ']');
    }

    @IsTest
    static void onARowTriedAgain() {
        Test.startTest();
        List<Database.SaveResult> results = Database.insert(new List<Account>{ new Account(Name = 'Sbdsigretry good'), new Account(Name = 'Sbdsigretry bad') }, false, AccessLevel.SYSTEM_MODE);
        List<String> seen = new List<String>();
        for (Database.SaveResult r : results) {
            seen.add(r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode().name() + ' ' + r.getErrors()[0].getMessage());
        }
        seen.add('enqueued ' + Limits.getQueueableJobs());
        String again = Sb_SigJob.enqueue('Sbdsigretry', 'again');
        Test.stopTest();
        Assert.fail(String.join(seen, ' | ') + ' | ' + again + ' | ran [' + ran() + ']');
    }

    @IsTest
    static void afterARollback() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        String first = Sb_SigJob.enqueue('Sbdsigrolled', 'first');
        Database.rollback(sp);
        String counted = 'enqueued ' + Limits.getQueueableJobs();
        String again = Sb_SigJob.enqueue('Sbdsigrolled', 'again');
        String third = Sb_SigJob.enqueue('Sbdsigrolled', 'third');
        Test.stopTest();
        Assert.fail(first + ' | ' + counted + ' | ' + again + ' | ' + third + ' | ran [' + ran() + ']');
    }

    @IsTest
    static void afterARollbackForOneFromBefore() {
        Test.startTest();
        String first = Sb_SigJob.enqueue('Sbdsigkept', 'first');
        Savepoint sp = Database.setSavepoint();
        Database.rollback(sp);
        String again = Sb_SigJob.enqueue('Sbdsigkept', 'again');
        Test.stopTest();
        Assert.fail(first + ' | ' + again + ' | ran [' + ran() + ']');
    }

    @IsTest
    static void caughtInTheTest() {
        Test.startTest();
        Sb_SigJob.enqueue('Sbdsigcaught', 'first');
        AsyncOptions options = new AsyncOptions();
        options.DuplicateSignature = new System.QueueableDuplicateSignature.Builder().addString('Sbdsigcaught').build();
        String seen;
        try {
            System.enqueueJob(new Sb_SigJob('again'), options);
        } catch (Exception e) {
            seen = e.getLineNumber() + ' | ' + e.getStackTraceString();
        }
        Test.stopTest();
        Assert.fail(seen);
    }

    @IsTest
    static void thrownInTheTest() {
        Test.startTest();
        Sb_SigJob.enqueue('Sbdsigthrown', 'first');
        AsyncOptions options = new AsyncOptions();
        options.DuplicateSignature = new System.QueueableDuplicateSignature.Builder().addString('Sbdsigthrown').build();
        System.enqueueJob(new Sb_SigJob('again'), options);
        Test.stopTest();
    }
}
