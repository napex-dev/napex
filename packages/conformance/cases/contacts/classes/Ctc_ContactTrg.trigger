// Plan probe of AccountContactRelation (cases/contacts/001): when the Contact's own triggers run, against those of the relation it creates.
trigger Ctc_ContactTrg on Contact (before insert, after insert, before update, after update) {
    if (Ctc_Trace.enabled) {
        for (Contact c : Trigger.new) System.debug('CONTACT ' + Trigger.operationType + ' ' + c.LastName + ' id=' + (c.Id != null) + ' account=' + (c.AccountId != null));
    }
}
