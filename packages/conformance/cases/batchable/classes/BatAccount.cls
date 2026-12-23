public class BatAccount implements Database.Batchable<Account> {
    public System.Iterable<Account> start(Database.BatchableContext bc) { return new List<Account>(); }
    public void execute(Database.BatchableContext bc, List<Account> scope) {}
    public void finish(Database.BatchableContext bc) {}
}
