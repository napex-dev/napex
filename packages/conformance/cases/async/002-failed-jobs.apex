// The AsyncApexJob row of a queueable, a future method and a batch start that threw, seen from a later transaction, and what the failed job saved.
System.enqueueJob(new Sb_AsyncFailingJob());
Sb_AsyncFailingJob.later();
Database.executeBatch(new Sb_AsyncFailingStart());
// next transaction after 20 seconds
for (AsyncApexJob j : [
    SELECT ApexClass.Name, MethodName, JobType, Status, JobItemsProcessed, TotalJobItems, NumberOfErrors, ExtendedStatus, CompletedDate
    FROM AsyncApexJob
    WHERE ApexClass.Name IN ('Sb_AsyncFailingJob', 'Sb_AsyncFailingStart') AND CreatedDate >= :System.now().addSeconds(-40)
    ORDER BY ApexClass.Name, JobType
]) {
    System.debug(j.ApexClass.Name + ' ' + j.MethodName + ' ' + j.JobType + ' ' + j.Status + ' ' + j.JobItemsProcessed + '/' + j.TotalJobItems + ' errors=' + j.NumberOfErrors + ' ' + j.ExtendedStatus + ' done=' + (j.CompletedDate != null));
}
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_Async%']);
delete [SELECT Id FROM Account WHERE Name LIKE 'Sb_Async%'];
