// A field update with reevaluateOnChange sets Done__c, which makes the second rule (Done__c is true, edited to subsequently meet it) run; one without it does not.
void step(String title, Sb_Wf__c r) {
    System.debug('--- ' + title);
    Sb_Wf__c s = [SELECT Note__c, Done__c FROM Sb_Wf__c WHERE Id = :r.Id];
    System.debug('result runs=' + Wf_Log.runs + ' note=' + s.Note__c + ' done=' + s.Done__c);
    Wf_Log.runs = 0;
}
Sb_Wf__c re = new Sb_Wf__c(Name = 're', Code__c = 'RE');
insert re;
step('with reevaluateOnChange: insert', re);
re.Note__c = 'edited';
update re;
step('with reevaluateOnChange: update', re);
Sb_Wf__c norev = new Sb_Wf__c(Name = 'nore', Code__c = 'NORE');
insert norev;
step('without it: insert', norev);
norev.Note__c = 'edited';
update norev;
step('without it: update', norev);
