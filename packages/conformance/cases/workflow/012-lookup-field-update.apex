// A field update of the lookup kind: OwnerId set to the queue Sb_Wf_Queue. The owner after the save, the update triggers it re-fires, and the same save with an owner already the queue.
Wf_Log.runs = 0;
Sb_Wf__c r = new Sb_Wf__c(Name = 'q', Code__c = 'OWNQ');
insert r;
Sb_Wf__c s = [SELECT OwnerId, Owner.Name, Owner.Type FROM Sb_Wf__c WHERE Id = :r.Id];
System.debug('owner ' + s.Owner.Name + ' ' + s.Owner.Type + ' is the running user ' + (s.OwnerId == UserInfo.getUserId()));
System.debug('runs ' + Wf_Log.runs);
Wf_Log.runs = 0;
s.Note__c = 'edited';
update s;
System.debug('update runs ' + Wf_Log.runs);
