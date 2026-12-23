public class Tst_BatchItems implements Database.Batchable<String> {
    List<String> items;
    public Tst_BatchItems(List<String> items) { this.items = items; }
    public Iterable<String> start(Database.BatchableContext ctx) {
        return items;
    }
    public void execute(Database.BatchableContext ctx, List<String> scope) {
        insert new Account(Name = 'items ' + String.join(scope, ','));
    }
    public void finish(Database.BatchableContext ctx) {}
}
