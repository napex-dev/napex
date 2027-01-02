public class Sb_CalloutSetupStartBatch implements Database.Batchable<Integer> {
    public Iterable<Integer> start(Database.BatchableContext context) {
        insert new Account(Name = 's');
        return new List<Integer>();
    }
    public void execute(Database.BatchableContext context, List<Integer> scope) {
    }
    public void finish(Database.BatchableContext context) {
    }
}
