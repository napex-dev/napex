public class Sb_AsyncFailingStart implements Database.Batchable<SObject> {
    public Database.QueryLocator start(Database.BatchableContext context) {
        Integer zero = 1 / 0;
        return Database.getQueryLocator('SELECT Id FROM Account LIMIT 1');
    }

    public void execute(Database.BatchableContext context, List<Account> scope) {
    }

    public void finish(Database.BatchableContext context) {
    }
}
