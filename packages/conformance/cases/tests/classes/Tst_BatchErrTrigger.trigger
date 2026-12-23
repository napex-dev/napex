trigger Tst_BatchErrTrigger on BatchApexErrorEvent (after insert) {
    for (BatchApexErrorEvent e : Trigger.new) {
        insert new Account(
            Name = 'evt|' + e.Phase + '|' + e.ExceptionType + '|' + e.Message + '|' + e.DoesExceedJobScopeMaxLength + '|' + e.JobScope,
            Description = e.AsyncApexJobId + '|' + (e.RequestId != null) + '|' + (e.EventUuid != null) + '|' + (e.CreatedById != null) + '|' + (e.CreatedDate != null) + '|' + (e.ReplayId != null) + '|' + e.StackTrace
        );
    }
}
