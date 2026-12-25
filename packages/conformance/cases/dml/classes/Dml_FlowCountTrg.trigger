trigger Dml_FlowCountTrg on Sb_Flow__c(before insert) {
    List<String> modes = new List<String>();
    for (Sb_Flow__c r : Trigger.new) {
        if (r.Name != null && r.Name.startsWith('cnt')) modes.add(r.Name + ':' + r.Mode__c);
    }
    if (!modes.isEmpty()) Dml_FlowCount.seen.add(String.join(modes, ' '));
}
