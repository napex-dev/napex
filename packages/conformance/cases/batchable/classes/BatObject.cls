public class BatObject implements Database.Batchable<Object> {
    public System.Iterable<Object> start(Database.BatchableContext bc) { return new List<Object>(); }
    public void execute(Database.BatchableContext bc, List<Object> scope) {}
    public void finish(Database.BatchableContext bc) {}
}
