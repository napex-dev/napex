// An interview that faults after it has saved a record: what of the flow's and the caller's work stays when Apex catches the failure.
insert new Sb_Flow__c(Name = 'mine', Mode__c = 'seed');
try { new Flow.Interview.Sb_Fault_Later(new Map<String, Object>()).start(); System.debug('started'); }
catch (Exception e) { System.debug(e.getTypeName()); }
for (Sb_Flow__c r : [SELECT Name FROM Sb_Flow__c ORDER BY Name]) System.debug('row ' + r.Name);
