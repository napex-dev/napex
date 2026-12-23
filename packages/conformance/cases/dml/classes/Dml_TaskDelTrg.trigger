trigger Dml_TaskDelTrg on Task (before delete, after delete, after undelete) {
    if (Dml_Trace.enabled) {
        for (Task t : Trigger.isUndelete ? Trigger.new : Trigger.old) System.debug(Trigger.operationType.name() + ' Task ' + t.Subject + ' isClosed=' + t.IsClosed + ' accountId=' + (t.AccountId == null ? 'null' : 'set'));
    }
}
