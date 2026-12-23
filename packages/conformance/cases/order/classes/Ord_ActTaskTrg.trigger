// Plan probe of Task (cases/order/008): what the triggers see of a Task on every event. A Task with the Subject Refused is refused before it is stored.
trigger Ord_ActTaskTrg on Task (before insert, after insert, before update, after update) {
    for (Task t : Trigger.new) {
        if (Ord_Act.enabled) System.debug('TASK ' + Trigger.operationType + ' ' + t.Subject + ' status=' + t.Status + ' priority=' + t.Priority + ' closed=' + t.IsClosed + ' account=' + (t.AccountId != null) + ' id=' + (t.Id != null));
        if (Trigger.isBefore && t.Subject == 'Refused') t.addError('refused by the trigger');
    }
}
