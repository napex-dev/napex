// Two rules that meet the criteria and set the same field to different values: the order the org applies them in is not known from one pair, so Napex raises a Gap.
Sb_Wf__c two = new Sb_Wf__c(Name = 'two', Code__c = 'TWO');
insert two;
System.debug('stored ' + [SELECT Note__c FROM Sb_Wf__c WHERE Id = :two.Id].Note__c);
