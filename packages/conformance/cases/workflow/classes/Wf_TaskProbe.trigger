trigger Wf_TaskProbe on Task (before insert, after insert) {
    if (Wf_Log.mode == 'task') {
        for (Task t : Trigger.new) System.debug(Trigger.operationType + ' task ' + t.Subject + ' what=' + (t.WhatId != null) + ' owner=' + (t.OwnerId != null) + ' status=' + t.Status + ' due in days=' + Date.today().daysBetween(t.ActivityDate));
    }
}
