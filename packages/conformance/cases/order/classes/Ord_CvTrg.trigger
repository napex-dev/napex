// Plan probe of ContentDocument and ContentDocumentLink (cases/order/004): what a ContentVersion's triggers see of the document the platform makes.
trigger Ord_CvTrg on ContentVersion (before insert, after insert) {
    if (Ord_Trace.enabled) {
        for (ContentVersion v : Trigger.new) System.debug('CV ' + Trigger.operationType + ' ' + v.Title + ' documentId=' + (v.ContentDocumentId != null) + ' id=' + (v.Id != null) + ' fields: number=' + v.VersionNumber + ' latest=' + v.IsLatest + ' size=' + v.ContentSize + ' type=' + v.FileType);
    }
}
