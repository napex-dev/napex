// Plan probe of AccountContactRelation (cases/contacts/001): what the relation's triggers see of the relation the platform makes for a contact.
trigger Ctc_AcrTrg on AccountContactRelation (before insert, after insert, before update, after update, before delete, after delete) {
    if (Ctc_Trace.enabled) {
        for (AccountContactRelation r : (List<AccountContactRelation>) (Trigger.isDelete ? Trigger.old : Trigger.new)) {
            System.debug('ACR ' + Trigger.operationType + ' account=' + (r.AccountId != null) + ' contact=' + (r.ContactId != null) + ' direct=' + r.IsDirect + ' active=' + r.IsActive + ' id=' + (r.Id != null));
        }
    }
}
