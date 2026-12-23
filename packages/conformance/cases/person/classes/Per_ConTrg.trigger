// A Contact trigger for the person-account cases: it must stay silent for a person contact.
trigger Per_ConTrg on Contact (before insert, after insert) {
    if (Per_Trace.enabled) {
        System.debug('CON ' + Trigger.operationType + ' (' + Trigger.new.size() + ')');
    }
}
