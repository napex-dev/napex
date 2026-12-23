// Plan probe of Event (cases/order/008): what the triggers see of an Event on every event. An Event with the Subject Refused is refused before it is stored.
trigger Ord_ActEventTrg on Event (before insert, after insert, before update, after update) {
    for (Event e : Trigger.new) {
        if (Ord_Act.enabled) System.debug('EVENT ' + Trigger.operationType + ' ' + e.Subject + ' showAs=' + e.ShowAs + ' duration=' + e.DurationInMinutes + ' end=' + (e.EndDateTime != null) + ' account=' + (e.AccountId != null) + ' id=' + (e.Id != null));
        if (Trigger.isBefore && e.Subject == 'Refused') e.addError('refused by the trigger');
    }
}
