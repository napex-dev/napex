// Criteria operations on a Date field against 3/15/2025: equals, lessThan, greaterOrEqual, with the day before, the day itself, the day after and a blank. A rule that meets sets Mode__c to C.
void probe(String code, List<Date> dues) {
    List<Sb_Wf__c> rows = new List<Sb_Wf__c>();
    for (Date d : dues) rows.add(new Sb_Wf__c(Name = 'n', Code__c = code, Mode__c = 'A', Due__c = d));
    insert rows;
    List<String> out = new List<String>();
    for (Sb_Wf__c r : rows) out.add(r.Due__c + ' -> ' + [SELECT Mode__c FROM Sb_Wf__c WHERE Id = :r.Id].Mode__c);
    System.debug(code + ': ' + String.join(out, '; '));
}
List<Date> dues = new List<Date>{ Date.newInstance(2025, 3, 14), Date.newInstance(2025, 3, 15), Date.newInstance(2025, 3, 16), null };
probe('DATE_EQ', dues);
probe('DATE_LT', dues);
probe('DATE_GT', dues);
