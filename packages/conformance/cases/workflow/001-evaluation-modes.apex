// The three evaluation criteria of a workflow rule: created only, created and every edit, created and edited to subsequently meet the criteria. Each rule sets Note__c; the triggers log every event.
void step(String title, Sb_Wf__c r) {
    System.debug('--- ' + title);
    System.debug('result runs=' + Wf_Log.runs + ' stored=' + [SELECT Code__c, Note__c FROM Sb_Wf__c WHERE Id = :r.Id].Note__c);
    Wf_Log.runs = 0;
}
Sb_Wf__c created = new Sb_Wf__c(Name = 'c', Code__c = 'CREATE', Note__c = 'mine');
insert created;
step('onCreateOnly: insert', created);
created.Note__c = 'edited';
update created;
step('onCreateOnly: update', created);

Sb_Wf__c all = new Sb_Wf__c(Name = 'a', Code__c = 'ALL', Note__c = 'mine');
insert all;
step('onAllChanges: insert', all);
all.Note__c = 'edited';
update all;
step('onAllChanges: update', all);

Sb_Wf__c trig = new Sb_Wf__c(Name = 't', Code__c = 'TRIG', Note__c = 'mine');
insert trig;
step('onCreateOrTriggeringUpdate: insert', trig);
trig.Note__c = 'edited';
update trig;
step('onCreateOrTriggeringUpdate: update while it meets the criteria already', trig);
trig.Code__c = 'OTHER';
update trig;
step('onCreateOrTriggeringUpdate: update to stop meeting them', trig);
trig.Code__c = 'TRIG';
update trig;
step('onCreateOrTriggeringUpdate: update to meet them again', trig);

Sb_Wf__c none = new Sb_Wf__c(Name = 'n', Code__c = 'NONE', Note__c = 'mine');
insert none;
step('no rule meets the criteria', none);
