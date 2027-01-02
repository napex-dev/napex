// 450 rows that meet a workflow rule with a field update: the trigger runs of its update among the batches of the insert.
Wf_Log.mode = 'sizes';
List<Sb_Wf__c> rows = new List<Sb_Wf__c>();
for (Integer i = 0; i < 450; i++) rows.add(new Sb_Wf__c(Name = 'w' + i, Code__c = Math.mod(i, 3) == 0 ? 'NONE' : 'TRIG', Note__c = 'mine'));
insert rows;
System.debug('set ' + [SELECT COUNT() FROM Sb_Wf__c WHERE Note__c = 'triggering']);
