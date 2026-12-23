public class Tst_BatchBoom implements Database.Batchable<String> {
    public Iterable<String> start(Database.BatchableContext ctx) {
        return new List<String>{ 'x' };
    }
    public void execute(Database.BatchableContext ctx, List<String> scope) {
        Integer x = 1 / 0;
    }
    public void finish(Database.BatchableContext ctx) {
        insert new Account(Name = 'boom finished');
    }
}
