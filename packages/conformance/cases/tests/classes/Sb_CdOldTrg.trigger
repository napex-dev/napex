// Probe of Trigger.old of a ContentDocument across the transactions of a test (cases/tests/Tst_ContentDocumentOld).
trigger Sb_CdOldTrg on ContentDocument (before update) {
    if (Sb_CdOld.enabled) {
        for (ContentDocument d : Trigger.new) Sb_CdOld.seen.add(Trigger.oldMap.get(d.Id).get('Title') + '>' + d.Title + ' ' + Trigger.oldMap.get(d.Id).get('ContentSize'));
    }
}
