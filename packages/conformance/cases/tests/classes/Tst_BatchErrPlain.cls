public class Tst_BatchErrPlain implements Database.Batchable<SObject> {
    public Database.QueryLocator start(Database.BatchableContext ctx) {
        return Database.getQueryLocator([SELECT Id FROM Account WHERE Name LIKE 'scope%']);
    }
    public void execute(Database.BatchableContext ctx, List<SObject> scope) {
        throw new IllegalArgumentException('boom in execute');
    }
    public void finish(Database.BatchableContext ctx) {}
}
