public class Sb_SvFail {
    public static List<String> seen = new List<String>();

    public static void run(Sb_Event2__e e) {
        String kind = e.Note__c.substringAfter('sbsv ');
        seen.add(kind + ' dml=' + Limits.getDmlStatements() + ' queries=' + Limits.getQueries());
        if (kind == 'limits') {
            seen.add('queries=' + Limits.getLimitQueries() + ' dml=' + Limits.getLimitDmlStatements() + ' cpu=' + Limits.getLimitCpuTime() + ' heap=' + Limits.getLimitHeapSize()
                + ' rows=' + Limits.getLimitQueryRows() + ' sosl=' + Limits.getLimitSoslQueries() + ' future=' + Limits.getLimitFutureCalls() + ' queueable=' + Limits.getLimitQueueableJobs() + ' async=' + Limits.getLimitAsyncCalls());
            return;
        }
        if (kind == 'role') {
            insert new UserRole(Name = 'Sbsv role', DeveloperName = 'Sbsv_role');
            return;
        }
        insert new Account(Name = 'Sbsv ' + kind);
        if (kind == 'throw') {
            Integer x = 1 / 0;
        }
        if (kind == 'adderror') e.addError('refused by the subscriber');
        if (kind == 'publishthenthrow') {
            EventBus.publish(new Sb_Event2__e(Note__c = 'sbsv ok'));
            Integer x = 1 / 0;
        }
    }
}
