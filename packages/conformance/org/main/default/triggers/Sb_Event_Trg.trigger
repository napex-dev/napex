trigger Sb_Event_Trg on Sb_Event__e (after insert) {
    List<Sb_Trig__c> rows = new List<Sb_Trig__c>();
    for (Sb_Event__e e : Trigger.new) {
        rows.add(new Sb_Trig__c(Note__c = e.Note__c, Count__c = e.Count__c));
    }
    insert rows;
}
