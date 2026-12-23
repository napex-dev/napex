public class Sb_LimitsAsync {
    @future
    public static void later() {
        System.debug('in future: ' + describe());
    }

    @future
    public static void laterToo() {
        System.debug('in second future');
    }

    public static String describe() {
        return 'aggregate=' + Limits.getLimitAggregateQueries() + ' sosl=' + Limits.getLimitSoslQueries()
            + ' asyncCalls=' + Limits.getLimitAsyncCalls() + ' futureCalls=' + Limits.getLimitFutureCalls()
            + ' mobilePush=' + Limits.getLimitMobilePushApexCalls() + ' cursors=' + Limits.getLimitApexCursors()
            + ' cursorRows=' + Limits.getLimitApexCursorRows() + ' fetchCalls=' + Limits.getLimitFetchCallsOnApexCursor()
            + ' pCursors=' + Limits.getLimitApexPaginationCursors() + ' pCursorRows=' + Limits.getLimitApexPaginationCursorRows()
            + ' cpu=' + Limits.getLimitCpuTime() + ' heap=' + Limits.getLimitHeapSize();
    }

    public class Job implements Queueable {
        public void execute(QueueableContext qc) {
            System.debug('in queueable: ' + describe());
            System.debug('queueable counts: asyncCalls=' + Limits.getAsyncCalls() + ' futureCalls=' + Limits.getFutureCalls() + ' queueable=' + Limits.getQueueableJobs());
        }
    }
}
