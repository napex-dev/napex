trigger Dml_EventDelTrg on Event (before delete, after delete, after undelete) {
    if (Dml_Trace.enabled) {
        for (Event e : Trigger.isUndelete ? Trigger.new : Trigger.old) System.debug(Trigger.operationType.name() + ' Event ' + e.Subject + ' dur=' + e.DurationInMinutes + ' activityDate=' + e.ActivityDate);
    }
}
