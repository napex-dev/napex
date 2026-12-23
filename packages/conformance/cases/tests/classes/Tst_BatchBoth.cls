public class Tst_BatchBoth implements Database.Batchable<SObject> {
    public Database.QueryLocator start(Database.BatchableContext c) {
        return Database.getQueryLocator('SELECT Id, Name FROM Account WHERE Name LIKE \'bo%\'');
    }
    public void execute(Database.BatchableContext c, List<Account> scope) {
        insert new Account(Name = 'ran typed ' + scope.size());
    }
    public void execute(Database.BatchableContext c, List<SObject> scope) {
        insert new Account(Name = 'ran generic ' + scope.size());
    }
    public void finish(Database.BatchableContext c) {}
}
