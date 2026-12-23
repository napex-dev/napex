// Plan probe of ContentDocumentLink (cases/order/004): what the triggers see of the link the platform makes for a new document.
trigger Ord_CdlTrg on ContentDocumentLink (before insert, after insert) {
    if (Ord_Trace.enabled) {
        for (ContentDocumentLink l : Trigger.new) System.debug('CDL ' + Trigger.operationType + ' share=' + l.ShareType + ' visibility=' + l.Visibility + ' document=' + (l.ContentDocumentId != null) + ' entity=' + String.valueOf(l.LinkedEntityId).substring(0, 3) + ' id=' + (l.Id != null));
    }
}
