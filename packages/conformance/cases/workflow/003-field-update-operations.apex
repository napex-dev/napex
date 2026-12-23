// What a field update puts in the field: a null, the next and the previous value of a picklist (from each value, and from none).
void step(String title, Sb_Wf__c r) {
    System.debug('--- ' + title);
    Sb_Wf__c s = [SELECT Note__c, Mode__c FROM Sb_Wf__c WHERE Id = :r.Id];
    System.debug('result runs=' + Wf_Log.runs + ' note=' + s.Note__c + ' mode=' + s.Mode__c);
    Wf_Log.runs = 0;
}
Sb_Wf__c nul = new Sb_Wf__c(Name = 'nul', Code__c = 'NULL', Note__c = 'mine');
insert nul;
step('null', nul);
List<String> modes = new List<String>{ 'A', 'B', 'C', null };
for (String m : modes) {
    Sb_Wf__c n = new Sb_Wf__c(Name = 'next', Code__c = 'NEXT', Mode__c = m);
    insert n;
    step('next value from ' + m, n);
}
for (String m : modes) {
    Sb_Wf__c p = new Sb_Wf__c(Name = 'prev', Code__c = 'PREV', Mode__c = m);
    insert p;
    step('previous value from ' + m, p);
}
