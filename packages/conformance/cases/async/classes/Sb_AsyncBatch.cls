public class Sb_AsyncBatch implements Database.Batchable<SObject> {
    static Integer seen = 0;
    Integer held = 0;

    public Database.QueryLocator start(Database.BatchableContext context) {
        note('start');
        return Database.getQueryLocator('SELECT Id, Name FROM Account WHERE Name LIKE \'Sb_Scope%\' ORDER BY Name');
    }

    public void execute(Database.BatchableContext context, List<Account> scope) {
        note('execute ' + scope[0].Name);
        if (scope[0].Name == 'Sb_Scope 2') {
            Integer zero = 1 / 0;
        }
    }

    public void finish(Database.BatchableContext context) {
        note('finish');
    }

    private void note(String phase) {
        seen++;
        held++;
        insert new Account(Name = 'Sb_Async ' + phase, Description = 'seen=' + seen + ' held=' + held + ' dml=' + Limits.getDmlStatements());
    }
}
