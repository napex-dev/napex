// A subscriber that fails, gated on the events of cases tests/Tst_SvFailingSubscriber.
trigger Sb_SvFailTrg on Sb_Event2__e (after insert) {
    for (Sb_Event2__e e : Trigger.new) {
        if (e.Note__c == null || !e.Note__c.startsWith('sbsv')) continue;
        Sb_SvFail.run(e);
    }
}
