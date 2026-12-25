trigger Evt_UndoAfterProbe on Sb_Event__e (after insert) {
    for (Sb_Event__e e : Trigger.new) {
        if (e.Note__c != null && e.Note__c.contains('Sbev')) Evt_Undo.got.add(e.Note__c);
    }
}
