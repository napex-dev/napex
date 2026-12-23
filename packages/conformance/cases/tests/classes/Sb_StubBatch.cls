public class Sb_StubBatch implements Database.Batchable<SObject> {
    public Stb_Service service;
    public Database.QueryLocator start(Database.BatchableContext c) { return Database.getQueryLocator('SELECT Id FROM Account'); }
    public void execute(Database.BatchableContext c, List<SObject> scope) { service.ping(); }
    public void finish(Database.BatchableContext c) { service.ping(); }
}
