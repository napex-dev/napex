// Plan probe of ContentDocument (cases/order/004): every event the platform accepts on it.
trigger Ord_CdTrg on ContentDocument (before insert, after insert, before update, after update, before delete, after delete, after undelete) {
    if (Ord_Trace.enabled) {
        for (ContentDocument d : (List<ContentDocument>) (Trigger.isDelete ? Trigger.old : Trigger.new)) System.debug('CD ' + Trigger.operationType + ' ' + d.Title + ' id=' + (d.Id != null));
    }
}
