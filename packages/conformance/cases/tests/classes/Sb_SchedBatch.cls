public class Sb_SchedBatch implements Schedulable, Database.Batchable<SObject> {
    public static List<String> log = new List<String>();

    public void execute(SchedulableContext ctx) {
        log.add('schedule');
        Database.executeBatch(new Sb_SchedBatch(), 10);
    }

    public Database.QueryLocator start(Database.BatchableContext c) {
        log.add('start');
        return Database.getQueryLocator('SELECT Id FROM Account');
    }

    public void execute(Database.BatchableContext c, List<SObject> scope) {
        log.add('execute ' + scope.size());
    }

    public void finish(Database.BatchableContext c) {
        log.add('finish');
    }
}
