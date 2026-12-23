trigger Sb_MergeLead on Lead (before insert, after insert, before update, after update, before delete, after delete, after undelete) {
    // Logs only the leads of the merge cases (company Sb_Merge...), so other cases are not touched (cases/triggers/056).
    List<Lead> rows = Trigger.isDelete ? Trigger.old : Trigger.new;
    for (Lead l : rows) {
        if (l.Company == null || !l.Company.startsWith('Sb_Merge')) continue;
        String master = Trigger.isDelete && Trigger.isAfter ? ' master ' + (l.MasterRecordId != null) : '';
        System.debug('trigger ' + (Trigger.isBefore ? 'before ' : 'after ') + Trigger.operationType + ' ' + l.LastName + ' ' + l.Company + ' phone ' + l.Phone + master);
    }
}
