public class Tst_B3_Batch implements Database.Batchable<SObject> {
    public static String inFinish;
    public static List<String> log = new List<String>();
    Date d; Datetime dt;
    public Tst_B3_Batch() {}
    public Tst_B3_Batch(Date d, Datetime dt) { this.d = d; this.dt = dt; }
    public Database.QueryLocator start(Database.BatchableContext bc) { return Database.getQueryLocator([SELECT Id FROM Account]); }
    public void execute(Database.BatchableContext bc, List<SObject> scope) { if (d != null) log.add('batch ' + d + ' ' + dt.formatGmt('yyyy-MM-dd')); }
    public void finish(Database.BatchableContext bc) {
        AsyncApexJob j = [SELECT Status, JobType, JobItemsProcessed, TotalJobItems, NumberOfErrors, ApexClass.Name FROM AsyncApexJob WHERE Id = :bc.getJobId()];
        inFinish = j.Status + ' ' + j.JobType + ' ' + j.JobItemsProcessed + '/' + j.TotalJobItems + ' errors ' + j.NumberOfErrors + ' ' + j.ApexClass.Name;
    }
}
