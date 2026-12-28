// Plan probe of a ContentVersion update (cases/order/057): what its update triggers see, and what they change or refuse.
trigger Ord_CvUpdTrg on ContentVersion (before update, after update) {
    if (Ord_UpdTrace.enabled) {
        for (ContentVersion v : Trigger.new) {
            ContentVersion old = (ContentVersion) Trigger.oldMap.get(v.Id);
            System.debug('CV ' + Trigger.operationType + ' title=' + old.Title + '>' + v.Title + ' description=' + old.Description + '>' + v.Description + ' latest=' + v.IsLatest + ' number=' + v.VersionNumber
                + ' size=' + v.ContentSize + ' type=' + v.FileType + ' path=' + v.PathOnClient + ' data=' + (v.VersionData == null ? 'null' : v.VersionData.toString()) + ' oldData=' + (old.VersionData == null ? 'null' : old.VersionData.toString()) + ' document=' + (v.ContentDocumentId != null));
            if (Trigger.isBefore && v.Title == 'change me') v.Title = 'changed by trigger';
            if (Trigger.isBefore && v.Title == 'refuse before') v.addError('refused before');
            if (Trigger.isAfter && v.Description == 'query me') System.debug('CV stored data=' + [SELECT VersionData FROM ContentVersion WHERE Id = :v.Id].VersionData.toString());
            if (Trigger.isAfter && v.Title == 'refuse after') v.addError('refused after');
        }
    }
}
