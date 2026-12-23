public class Tst_BatchRename implements Database.Batchable<SObject>, Database.Stateful {
    Integer seen = 0;
    Integer executes = 0;
    public Database.QueryLocator start(Database.BatchableContext ctx) {
        return Database.getQueryLocator('SELECT Id, Name FROM Account WHERE Name LIKE \'in%\' ORDER BY Name');
    }
    public void execute(Database.BatchableContext ctx, List<Account> scope) {
        executes++;
        seen += scope.size();
        for (Account a : scope) a.Name = 'out' + a.Name.substring(2);
        update scope;
    }
    public void finish(Database.BatchableContext ctx) {
        insert new Account(Name = 'finished ' + seen + ' in ' + executes + ' isBatch ' + System.isBatch() + ' isQueueable ' + System.isQueueable() + ' job ' + (ctx.getJobId() != null));
    }
}
