trigger Evt_UndoImmProbe on Sb_Imm__e (after insert) {
    for (Sb_Imm__e e : Trigger.new) {
        if (e.Note__c != null && e.Note__c.contains('Sbev')) Evt_Undo.got.add(e.Note__c);
    }
}
