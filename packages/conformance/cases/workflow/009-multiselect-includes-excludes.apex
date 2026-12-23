// The criteria operations includes and excludes on a multi-select picklist: the rule Sb_Wf_Incl includes `A,B`, Sb_Wf_Excl excludes `A`. A rule that meets sets Mode__c to C.
void probe(String code, List<String> tags) {
    List<Sb_Wf__c> rows = new List<Sb_Wf__c>();
    for (String t : tags) rows.add(new Sb_Wf__c(Name = 'n', Code__c = code, Mode__c = 'A', Tags__c = t));
    insert rows;
    List<String> out = new List<String>();
    for (Sb_Wf__c r : rows) out.add(r.Tags__c + ' -> ' + [SELECT Mode__c FROM Sb_Wf__c WHERE Id = :r.Id].Mode__c);
    System.debug(code + ': ' + String.join(out, '; '));
}
probe('INCL', new List<String>{ 'A', 'B', 'A;B', 'C', 'A;C', 'B;C', 'A;B;C', null });
probe('EXCL', new List<String>{ null, 'B', 'C', 'B;C', 'A', 'A;B', 'A;B;C' });
