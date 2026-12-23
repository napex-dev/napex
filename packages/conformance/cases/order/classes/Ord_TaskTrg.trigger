// Plan probe of the Enhanced Email Task copy (cases/order/005, 006): the Task triggers see the copy the org makes for an EmailMessage.
trigger Ord_TaskTrg on Task (before insert, after insert) {
    if (Ord_Trace.enabled) {
        for (Task t : Trigger.new) System.debug('TASK ' + Trigger.operationType + ' ' + t.Subject + ' status=' + t.Status + ' subtype=' + t.TaskSubtype + ' priority=' + t.Priority + ' what=' + (t.WhatId != null) + ' owner=' + (t.OwnerId != null) + ' id=' + (t.Id != null));
    }
}
