// Probe of the ContentDocument a version's update or insert saves (cases/order/058): what Trigger.old holds, next to Trigger.new.
trigger Ord_CdOldTrg on ContentDocument (before update, after update) {
    if (Ord_OldTrace.enabled) {
        for (ContentDocument d : Trigger.new) {
            ContentDocument old = (ContentDocument) Trigger.oldMap.get(d.Id);
            System.debug(Trigger.operationType
                + ' title=' + old.Title + '>' + d.Title
                + ' sharing=' + old.SharingPrivacy + '>' + d.SharingPrivacy
                + ' description=' + old.Description + '>' + d.Description
                + ' size=' + old.ContentSize + '>' + d.ContentSize
                + ' type=' + old.FileType + '>' + d.FileType
                + ' latest=' + Ord_OldTrace.versions.get(old.LatestPublishedVersionId) + '>' + Ord_OldTrace.versions.get(d.LatestPublishedVersionId)
               );
            if (Trigger.isBefore && Ord_OldTrace.refuse) d.addError('refused by document');
        }
    }
}
