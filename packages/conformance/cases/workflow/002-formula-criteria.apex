// A rule whose criteria are a formula (Amount__c > 100, created and edited to subsequently meet it), with a field update that is a formula.
void step(String title, Sb_Wf__c r) {
    System.debug('--- ' + title);
    System.debug('result runs=' + Wf_Log.runs + ' stored=' + [SELECT Note__c FROM Sb_Wf__c WHERE Id = :r.Id].Note__c);
    Wf_Log.runs = 0;
}
Sb_Wf__c big = new Sb_Wf__c(Name = 'big', Code__c = 'F', Amount__c = 150, Note__c = 'mine');
insert big;
step('insert meeting the formula', big);
big.Amount__c = 200;
update big;
step('update, still meeting it', big);
big.Amount__c = 50;
update big;
step('update to stop meeting it', big);
big.Amount__c = 300;
update big;
step('update to meet it again', big);
Sb_Wf__c small = new Sb_Wf__c(Name = 'small', Code__c = 'F', Amount__c = 10, Note__c = 'mine');
insert small;
step('insert not meeting it', small);
Sb_Wf__c blank = new Sb_Wf__c(Name = 'blank', Code__c = 'F', Note__c = 'mine');
insert blank;
step('insert with a blank amount', blank);
