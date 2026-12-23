@IsTest
private class Tst_B4_BatchRowEdges {
    static String row(Id jobId) {
        List<AsyncApexJob> js = [SELECT Status, JobItemsProcessed, TotalJobItems, NumberOfErrors, ExtendedStatus FROM AsyncApexJob WHERE Id = :jobId];
        return js.isEmpty() ? 'no row' : js[0].Status + ' ' + js[0].JobItemsProcessed + '/' + js[0].TotalJobItems + ' errors ' + js[0].NumberOfErrors + ' [' + js[0].ExtendedStatus + ']';
    }

    @IsTest
    static void emptyQueryLocator() {
        Test.startTest();
        Id jobId = Database.executeBatch(new Tst_B4_EmptyBatch());
        String before = row(jobId);
        Test.stopTest();
        System.assertEquals('before [Queued 0/0 errors 0 [null]] inFinish [Completed 0/0 errors 0] after [Completed 0/0 errors 0 [null]]', 'before [' + before + '] inFinish [' + Tst_B4_EmptyBatch.inFinish + '] after [' + row(jobId) + ']');
    }

    @IsTest
    static void emptyIterable() {
        Test.startTest();
        Id jobId = Database.executeBatch(new Tst_B4_IterableEmptyBatch());
        String before = row(jobId);
        Test.stopTest();
        System.assertEquals('before [Queued 0/0 errors 0 [null]] inFinish [Completed 0/0 errors 0] after [Completed 0/0 errors 0 [null]]', 'before [' + before + '] inFinish [' + Tst_B4_IterableEmptyBatch.inFinish + '] after [' + row(jobId) + ']');
    }

    @IsTest
    static void executeThrows() {
        insert new Account(Name = 'a');
        Test.startTest();
        Id jobId = Database.executeBatch(new Tst_B4_ThrowingBatch());
        String before = row(jobId);
        String thrown = 'none';
        try { Test.stopTest(); } catch (Exception e) { thrown = e.getTypeName() + ' ' + e.getMessage(); }
        System.assertEquals('thrown [System.IllegalArgumentException boom] before [Queued 0/0 errors 0 [null]] inFinish [finish not called] after [Processing 0/1 errors 0 [null]]', 'thrown [' + thrown + '] before [' + before + '] inFinish [' + Tst_B4_ThrowingBatch.inFinish + '] after [' + row(jobId) + ']');
    }
}
