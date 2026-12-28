// Probe of the VersionData a version's update trigger sees across the transactions of a test (cases/tests/Tst_ContentDocumentOld).
trigger Sb_CvOldTrg on ContentVersion (before update) {
    if (Sb_CdOld.watching) {
        for (ContentVersion v : Trigger.new) Sb_CdOld.seen.add('data ' + (v.VersionData == null ? 'null' : v.VersionData.toString()));
    }
}
