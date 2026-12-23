public class Tst_NpspJobStaticsBatch implements Database.Batchable<SObject> {
    public static List<String> log = new List<String>();
    public static Integer count = 0;
    public Database.QueryLocator start(Database.BatchableContext bc) {
        count += 1;
        log.add('start count ' + count);
        return Database.getQueryLocator('SELECT Id FROM Account');
    }
    public void execute(Database.BatchableContext bc, List<SObject> scope) {
        count += 1;
        log.add('execute count ' + count);
    }
    public void finish(Database.BatchableContext bc) {
        count += 1;
        log.add('finish count ' + count);
    }
}
