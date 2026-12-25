public class Sb_SvBatch implements Database.Batchable<SObject>, Database.Stateful {
    String fails;
    public Sb_SvBatch(String fails) { this.fails = fails; }
    public List<SObject> start(Database.BatchableContext c) {
        insert new Account(Name = 'Sbfj start');
        return [SELECT Id FROM Account WHERE Name = 'Sbfj scope'];
    }
    public void execute(Database.BatchableContext c, List<SObject> scope) {
        insert new Account(Name = 'Sbfj execute');
        if (fails == 'execute') { Integer x = 1 / 0; }
    }
    public void finish(Database.BatchableContext c) {
        insert new Account(Name = 'Sbfj finish');
        if (fails == 'finish') { Integer x = 1 / 0; }
    }
}
