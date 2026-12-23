// The trigger of the plan probe (cases/order/003): one debug line per event, so the case shows when the save's phases ran.
trigger Ord_ProbeTrg on Sb_Probe__c (before insert, after insert, before update, after update, before delete, after delete, after undelete) {
    List<String> out = new List<String>();
    for (Sb_Probe__c r : (List<Sb_Probe__c>) (Trigger.isDelete ? Trigger.old : Trigger.new)) {
        out.add(r.Name + ' id=' + (r.Id != null) + ' created=' + (r.CreatedDate != null) + ' note=' + r.Note__c);
    }
    System.debug('PROBE ' + Trigger.operationType + ' (' + String.join(out, ', ') + ')');
}
