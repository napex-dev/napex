public class Tst_B4_ThrowingBatch implements Database.Batchable<SObject> {
    public static String inFinish = 'finish not called';
    public Database.QueryLocator start(Database.BatchableContext bc) { return Database.getQueryLocator([SELECT Id FROM Account]); }
    public void execute(Database.BatchableContext bc, List<SObject> scope) { throw new IllegalArgumentException('boom'); }
    public void finish(Database.BatchableContext bc) {
        List<AsyncApexJob> js = [SELECT Status, JobItemsProcessed, TotalJobItems, NumberOfErrors, ExtendedStatus FROM AsyncApexJob WHERE Id = :bc.getJobId()];
        inFinish = js.isEmpty() ? 'no row' : js[0].Status + ' ' + js[0].JobItemsProcessed + '/' + js[0].TotalJobItems + ' errors ' + js[0].NumberOfErrors + ' [' + js[0].ExtendedStatus + ']';
    }
}
