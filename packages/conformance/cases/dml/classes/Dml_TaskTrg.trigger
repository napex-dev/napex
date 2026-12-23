trigger Dml_TaskTrg on Task (before insert, before update, after insert, after update) {
    if (Dml_Trace.enabled) {
        for (Task t : Trigger.new) System.debug(Dml_Trace.task(t, Trigger.operationType.name()));
    }
}
