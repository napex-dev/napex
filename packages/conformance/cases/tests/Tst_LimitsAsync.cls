@IsTest
private class Tst_LimitsAsync {
    static String seen = '';

    static String describe() {
        return 'aggregate=' + Limits.getLimitAggregateQueries() + ' sosl=' + Limits.getLimitSoslQueries()
            + ' asyncCalls=' + Limits.getLimitAsyncCalls() + ' futureCalls=' + Limits.getLimitFutureCalls()
            + ' mobilePush=' + Limits.getLimitMobilePushApexCalls() + ' cursors=' + Limits.getLimitApexCursors()
            + ' cursorRows=' + Limits.getLimitApexCursorRows() + ' fetchCalls=' + Limits.getLimitFetchCallsOnApexCursor()
            + ' pCursors=' + Limits.getLimitApexPaginationCursors() + ' pCursorRows=' + Limits.getLimitApexPaginationCursorRows()
            + ' cpu=' + Limits.getLimitCpuTime() + ' heap=' + Limits.getLimitHeapSize();
    }

    public class Job implements Queueable {
        public void execute(QueueableContext qc) {
            seen = describe() + ' counts async=' + Limits.getAsyncCalls() + ' future=' + Limits.getFutureCalls()
                + ' cpu=' + (Limits.getCpuTime() >= 0) + ' heap=' + (Limits.getHeapSize() >= 0);
        }
    }

    @future
    static void later() {
        insert new Account(Name = describe() + ' counts async=' + Limits.getAsyncCalls() + ' future=' + Limits.getFutureCalls());
    }

    @IsTest
    static void inATest() {
        System.assertEquals('aggregate=300 sosl=20 asyncCalls=200 futureCalls=50 mobilePush=10 cursors=50 cursorRows=50000000 fetchCalls=100 pCursors=50 pCursorRows=100000 cpu=10000 heap=10000000', describe());
    }

    @IsTest
    static void inAQueueable() {
        Test.startTest();
        System.enqueueJob(new Job());
        Test.stopTest();
        System.assertEquals('aggregate=600 sosl=20 asyncCalls=51 futureCalls=50 mobilePush=10 cursors=50 cursorRows=50000000 fetchCalls=100 pCursors=50 pCursorRows=100000 cpu=60000 heap=25000000 counts async=0 future=0 cpu=true heap=true', seen);
    }

    @IsTest
    static void inAFuture() {
        Test.startTest();
        later();
        Test.stopTest();
        System.assertEquals('aggregate=600 sosl=20 asyncCalls=51 futureCalls=50 mobilePush=10 cursors=50 cursorRows=50000000 fetchCalls=100 pCursors=50 pCursorRows=100000 cpu=60000 heap=25000000 counts async=0 future=0', [SELECT Name FROM Account LIMIT 1].Name);
    }

    @IsTest
    static void callsCounted() {
        Test.startTest();
        later();
        System.assertEquals(1, Limits.getAsyncCalls(), 'future');
        System.assertEquals(1, Limits.getFutureCalls(), 'future calls');
        System.enqueueJob(new Job());
        System.assertEquals(2, Limits.getAsyncCalls(), 'queueable');
        System.assertEquals(1, Limits.getFutureCalls(), 'future calls after queueable');
        System.assertEquals(1, Limits.getQueueableJobs(), 'queueable jobs');
        Test.stopTest();
    }

    @IsTest
    static void searchesCounted() {
        insert new Account(Name = 'sosl');
        System.assertEquals(0, Limits.getSoslQueries());
        List<List<SObject>> found = [FIND 'sosl' IN ALL FIELDS RETURNING Account(Name)];
        System.assertEquals(1, Limits.getSoslQueries(), 'inline');
        System.assertEquals(0, Limits.getQueries(), 'not a SOQL query');
        Test.startTest();
        System.assertEquals(0, Limits.getSoslQueries(), 'fresh after startTest');
        Search.query('FIND \'sosl\' IN ALL FIELDS RETURNING Account(Name)');
        System.assertEquals(1, Limits.getSoslQueries(), 'Search.query');
        Test.stopTest();
    }
}
