// What a new version's own triggers see of the Description and sharing fields (cases/order/059).
trigger Ord_CvDescTrg on ContentVersion (before insert, after insert) {
    if (Ord_OldTrace.enabled) {
        for (ContentVersion v : Trigger.new) if (v.Title.length() == 1) System.debug(Trigger.operationType + ' version ' + v.Title + ' description=' + v.Description + ' sharing=' + v.SharingOption + ' ' + v.SharingPrivacy);
    }
}
