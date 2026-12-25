public class Sb_AsyncRows {
    public static Integer seen = 0;

    @future
    public static void later(Boolean fail) {
        seen++;
        insert new Account(Name = 'Sb_Async future', Description = 'seen=' + seen);
        if (fail) {
            Integer zero = 1 / 0;
        }
    }

    public static void show() {
        for (AsyncApexJob j : [
            SELECT ApexClass.Name, MethodName, JobType, Status, JobItemsProcessed, TotalJobItems, NumberOfErrors, ExtendedStatus, CompletedDate, CreatedById, ParentJobId
            FROM AsyncApexJob
            WHERE ApexClass.Name IN ('Sb_AsyncRows', 'Sb_AsyncBatch') AND CreatedDate >= :System.now().addSeconds(-30)
            ORDER BY ApexClass.Name, MethodName, Status, JobType
        ]) {
            System.debug(j.ApexClass.Name + ' ' + j.MethodName + ' ' + j.JobType + ' ' + j.Status + ' ' + j.JobItemsProcessed + '/' + j.TotalJobItems + ' errors=' + j.NumberOfErrors + ' ' + j.ExtendedStatus + ' done=' + (j.CompletedDate != null) + ' mine=' + (j.CreatedById == UserInfo.getUserId()) + ' parent=' + (j.ParentJobId != null));
        }
    }
}
