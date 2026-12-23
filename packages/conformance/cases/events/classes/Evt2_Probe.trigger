trigger Evt2_Probe on Sb_Event2__e (after insert) {
    List<String> notes = new List<String>();
    for (Sb_Event2__e e : Trigger.new) notes.add(e.Note__c);
    Evt_Log.seen.add('Event2 ' + Trigger.operationType + ' size=' + Trigger.size + ' [' + String.join(notes, ',') + ']');
}
