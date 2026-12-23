public class Tst_BatchErrBatch implements Database.Batchable<SObject>, Database.RaisesPlatformEvents {
    private final String phase;
    public Tst_BatchErrBatch(String phase) {
        this.phase = phase;
    }
    public Database.QueryLocator start(Database.BatchableContext ctx) {
        if (phase == 'START') throw new IllegalArgumentException('boom in start');
        return Database.getQueryLocator([SELECT Id FROM Account WHERE Name LIKE 'scope%' ORDER BY Name]);
    }
    public void execute(Database.BatchableContext ctx, List<SObject> scope) {
        if (phase == 'EXECUTE') throw new IllegalArgumentException('boom in execute');
    }
    public void finish(Database.BatchableContext ctx) {
        if (phase == 'FINISH') throw new IllegalArgumentException('boom in finish');
    }
}
