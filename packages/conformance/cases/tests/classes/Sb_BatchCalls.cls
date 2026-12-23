public class Sb_BatchCalls implements Database.Batchable<SObject>, Database.AllowsCallouts {
    public Database.QueryLocator start(Database.BatchableContext c) { return Database.getQueryLocator('SELECT Id FROM Account'); }
    public void execute(Database.BatchableContext c, List<SObject> scope) { Sb_JobCallout.log.add('execute ' + Sb_JobCallout.callout()); }
    public void finish(Database.BatchableContext c) { Sb_JobCallout.log.add('finish ' + Sb_JobCallout.callout()); }
}
