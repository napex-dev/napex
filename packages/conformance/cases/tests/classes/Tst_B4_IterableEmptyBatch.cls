public class Tst_B4_IterableEmptyBatch implements Database.Batchable<String> {
    public static String inFinish = 'finish not called';
    public Iterable<String> start(Database.BatchableContext bc) { return new List<String>(); }
    public void execute(Database.BatchableContext bc, List<String> scope) {}
    public void finish(Database.BatchableContext bc) {
        List<AsyncApexJob> js = [SELECT Status, JobItemsProcessed, TotalJobItems, NumberOfErrors FROM AsyncApexJob WHERE Id = :bc.getJobId()];
        inFinish = js.isEmpty() ? 'no row' : js[0].Status + ' ' + js[0].JobItemsProcessed + '/' + js[0].TotalJobItems + ' errors ' + js[0].NumberOfErrors;
    }
}
