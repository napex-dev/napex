// Plan probe of a ContentVersion update (cases/order/057): a ContentDocument that refuses what the version hands it.
trigger Ord_CvUpdCdTrg on ContentDocument (before update) {
    if (Ord_UpdTrace.enabled) {
        for (ContentDocument d : Trigger.new) {
            System.debug('CD title=' + d.Title + ' description=' + d.Description + ' size=' + d.ContentSize);
            if (d.Title == 'refuse document') d.addError('refused by document');
        }
    }
}
