// What the update triggers that a field update re-fires see and do: a field update that changes nothing, a bulk save, a before trigger that writes in the re-fire, and a re-fire that refuses.
void step(String title) {
    System.debug('--- ' + title);
}
step('a field update that changes nothing');
Sb_Wf__c same = new Sb_Wf__c(Name = 'same', Code__c = 'ALL', Note__c = 'all changes');
insert same;
System.debug('stored ' + [SELECT Note__c FROM Sb_Wf__c WHERE Id = :same.Id].Note__c + ' runs=' + Wf_Log.runs);
Wf_Log.runs = 0;
same.Note__c = 'all changes';
update same;
System.debug('update to the same value: runs=' + Wf_Log.runs);
Wf_Log.runs = 0;

step('bulk: two of three rows meet the criteria');
insert new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'b1', Code__c = 'ALL'), new Sb_Wf__c(Name = 'b2', Code__c = 'NO'), new Sb_Wf__c(Name = 'b3', Code__c = 'ALL') };
System.debug('runs=' + Wf_Log.runs);
Wf_Log.runs = 0;

step('a before update trigger in the re-fire writes Amount__c');
Wf_Log.mode = 'before';
Sb_Wf__c writes = new Sb_Wf__c(Name = 'w', Code__c = 'ALL', Amount__c = 1);
insert writes;
System.debug('stored note=' + [SELECT Note__c FROM Sb_Wf__c WHERE Id = :writes.Id].Note__c + ' amount=' + [SELECT Amount__c FROM Sb_Wf__c WHERE Id = :writes.Id].Amount__c);
Wf_Log.mode = '';
Wf_Log.runs = 0;

step('a trigger refuses in the re-fire');
Wf_Log.mode = 'throw';
try {
    insert new Sb_Wf__c(Name = 'x', Code__c = 'ALL');
    System.debug('inserted');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().left(120));
}
System.debug('rows left ' + [SELECT COUNT() FROM Sb_Wf__c WHERE Name = 'x']);
Wf_Log.mode = '';
