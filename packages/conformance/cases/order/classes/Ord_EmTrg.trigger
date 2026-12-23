// Plan probe of the Enhanced Email Task copy (cases/order/005, 006): what the EmailMessage triggers see of the message and of the Task the org makes for it. A message with the Subject Refused is refused before it is stored.
trigger Ord_EmTrg on EmailMessage (before insert, after insert) {
    for (EmailMessage m : Trigger.new) {
        if (Ord_Trace.enabled) System.debug('EM ' + Trigger.operationType + ' ' + m.Subject + ' status=' + m.Status + ' activity=' + (m.ActivityId != null) + ' id=' + (m.Id != null));
        if (Trigger.isBefore && m.Subject == 'Refused') m.addError('refused by the trigger');
    }
}
