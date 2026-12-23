trigger Dml_EventTrg on Event (before insert, before update, after insert, after update) {
    if (Dml_Trace.enabled) {
        for (Event e : Trigger.new) System.debug(Dml_Trace.event(e, Trigger.operationType.name()));
    }
}
